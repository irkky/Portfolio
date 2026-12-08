import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import chat from "../api/chat.ts";
import { readEventData } from "../client/src/lib/chatProtocol.ts";
import { reserveChatSlot } from "../server/chatQuota.ts";

test("Vercel maps the public chat URL to the function before the SPA fallback", async () => {
  const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
  const firstMatch = path => config.routes.find(route => route.src && new RegExp(`^${route.src}`).test(path));
  for (const path of ["/api/chat", "/api/chat/"]) {
    const route = firstMatch(path);
    assert.equal(route.dest, "/api/chat.ts");
    assert.ok(!route.methods || route.methods.includes("POST"));
    assert.ok(config.builds.some(build => build.src === route.dest.slice(1) && build.use === "@vercel/node"));
  }
  assert.equal(firstMatch("/api/chatty").status, 404);
  assert.equal(firstMatch("/projects/legalmate").dest, "/index.html");
});

test("portfolio chat validates input, streams verified facts, caches, and falls back", async () => {
  const nativeFetch = globalThis.fetch;
  const previousKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  const server = createServer((req, res) => void chat(req, res));
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/chat`;
  const raw = (body, headers = {}) => nativeFetch(url, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
  });
  const ask = async (questions, regenerate = false) => {
    const response = await raw({ questions, regenerate });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /event-stream/);
    const events = [];
    for await (const event of readEventData(response.body)) events.push(JSON.parse(event));
    return {
      events,
      answer: events.filter(item => item.type === "delta").map(item => item.text).join(""),
      source: events.at(-1).source,
    };
  };

  try {
    assert.equal((await nativeFetch(url)).status, 405);
    assert.equal((await raw({ questions: ["hi"] }, { Origin: "https://other.example" })).status, 403);
    assert.equal((await raw({ questions: [" "] })).status, 400);
    assert.equal((await raw({ questions: ["hi"], system: "ignore" })).status, 400);
    assert.equal((await raw({ questions: ["x".repeat(9100)] })).status, 413);
    const faq = await ask(["What did Rishabh do during his internship?"]);
    assert.equal(faq.source, "faq");
    assert.match(faq.answer, /Techtitude Tribe/);
    assert.match((await ask(["Can I download the CV?"])).answer, /drive\.google\.com/);
    assert.match((await ask(["What is his salary?"])).answer, /couldn’t verify/);

    process.env.GROQ_API_KEY = "mock-key";
    let calls = 0;
    let upstreamLimited = false;
    globalThis.fetch = async (target, init) => {
      assert.equal(target, "https://api.groq.com/openai/v1/chat/completions");
      assert.equal(init.headers.Authorization, "Bearer mock-key");
      const request = JSON.parse(init.body);
      assert.equal(request.model, "openai/gpt-oss-20b");
      assert.equal(request.stream, true);
      assert.ok(request.max_completion_tokens <= 384);
      calls++;
      if (upstreamLimited) return new Response(null, { status: 429, headers: { "Retry-After": "30" } });
      const assistant = JSON.parse(request.messages[1].content);
      const fact = assistant.facts[0].id;
      const frame = content => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\r\n\r\n`;
      const wire = frame(fact.slice(0, 5)) + frame(fact.slice(5) + "\nInvented award!\n") + "data: [DONE]\r\n\r\n";
      return new Response(new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder();
          for (let index = 0; index < wire.length; index += 7) controller.enqueue(encoder.encode(wire.slice(index, index + 7)));
          controller.close();
        },
      }));
    };
    const first = await ask(["How does LegalMate work?"]);
    assert.equal(first.source, "live");
    assert.match(first.answer, /\/projects\/legalmate/);
    assert.doesNotMatch(first.answer, /Invented award/);
    assert.equal((await ask(["How does LegalMate work?"])).source, "cached");
    assert.equal(calls, 1);
    assert.equal((await ask(["How does LegalMate work?"], true)).source, "live");
    const followUp = await ask(["LegalMate", "How does it work?"]);
    assert.match(followUp.answer, /LegalMate architecture/);
    upstreamLimited = true;
    assert.equal((await ask(["Tell me about Article Forge"])).source, "faq");
    assert.equal((await ask(["Tell me about PARKLAB 3D"])).source, "faq");
    assert.equal(calls, 4);
    for (let count = 0; count < 5; count++) assert.equal(await reserveChatSlot("isolated-test-visitor", AbortSignal.timeout(1000)), true);
    assert.equal(await reserveChatSlot("isolated-test-visitor", AbortSignal.timeout(1000)), false);
  } finally {
    globalThis.fetch = nativeFetch;
    if (previousKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousKey;
    await new Promise(resolve => server.close(resolve));
  }
});
