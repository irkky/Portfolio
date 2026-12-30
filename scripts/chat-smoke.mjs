import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import chat from "../api/chat.ts";
import { readEventData } from "../client/src/lib/chatProtocol.ts";
import { reserveChatSlot } from "../server/chatQuota.ts";
import { conversationalReply, findPortfolioLinks, findSkillFit } from "../server/portfolioKnowledge.ts";

test("casual chat stays relevant and link questions use the portfolio’s public URLs", () => {
  assert.match(conversationalReply("i just want to do time pass here"), /We can chat/);
  assert.equal(conversationalReply("What is his LeetCode profile?"), undefined);
  assert.match(findPortfolioLinks("What is his LeetCode profile?"), /\[LeetCode\]\(https:\/\/leetcode\.com\/irkky\/\)/);
  assert.match(findPortfolioLinks("Share his social links"), /https:\/\/www\.credly\.com\//);
  assert.match(findPortfolioLinks("GitHub repo for Twiggy Genie"), /https:\/\/github\.com\/irkky\/twiggy-genie/);
  assert.match(findPortfolioLinks("Live demo for Twiggy Genie"), /https:\/\/twiggy-genie-jade\.vercel\.app\//);
  assert.match(findPortfolioLinks("GitHub repo for Article Forge"), /https:\/\/github\.com\/irkky\/AI-Article-Forge/);
  assert.match(findPortfolioLinks("Live demo for Article Forge"), /https:\/\/ai-article-forge\.vercel\.app\//);
  assert.equal(findPortfolioLinks("How does LegalMate work?"), undefined);
  const legalFit = findSkillFit("Can he build a React feature in LegalMate?");
  assert.deepEqual(legalFit.examples.map(example => example.href), ["/projects/legalmate"]);
});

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
  const fitQuestion = "Will he be able to work for React project?";

  try {
    assert.equal((await nativeFetch(url)).status, 405);
    assert.equal((await raw({ questions: ["hi"] }, { Origin: "https://other.example" })).status, 403);
    assert.equal((await raw({ questions: [" "] })).status, 400);
    assert.equal((await raw({ questions: ["hi"], system: "ignore" })).status, 400);
    assert.equal((await raw({ questions: ["x".repeat(9100)] })).status, 413);
    const faq = await ask(["What did Rishabh do during his internship?"]);
    assert.equal(faq.source, "faq");
    assert.match(faq.answer, /Techtitude Tribe/);
    const fitFallback = await ask([fitQuestion]);
    assert.equal(fitFallback.source, "faq");
    assert.match(fitFallback.answer, /^Yes\. Rishabh has hands-on \*\*React\*\* experience\./);
    assert.match(fitFallback.answer, /\[History of India\]\(\/projects\/india-through-time\)/);
    assert.match(fitFallback.answer, /\[Article Forge\]\(\/projects\/article-forge\)/);
    assert.match(fitFallback.answer, /\[Twiggy Genie\]\(\/projects\/twiggy-genie\)/);
    const unverified = await ask(["Can he build a React feature in PARKLAB 3D?"]);
    assert.equal(unverified.source, "portfolio");
    assert.match(unverified.answer, /couldn’t verify \*\*React\*\* experience from the project you mentioned/);
    for (const question of ["What is his profession?", "What's his occupation?", "What does he do for a living?"]) {
      const result = await ask([question]);
      assert.equal(result.source, "faq", question);
      assert.match(result.answer, /Rishabh is an AI\/ML developer/, question);
    }
    assert.match((await ask(["Can I download the CV?"])).answer, /\/rishabh-kumar-kannaujiya-resume\.pdf\?download=1/);
    assert.match((await ask(["What is his salary?"])).answer, /couldn’t verify/);
    for (const [question, expected] of [
      ["what is his name?", /Rishabh Kumar Kannaujiya/],
      ["does he will be able to speak hindi and english", /Rishabh speaks Hindi and English\./],
      ["What languages does he speak?", /Rishabh speaks Hindi and English\./],
      ["How old is he?", /Rishabh is 22 years old\./],
      ["where he lives in?", /Bengaluru, India/],
      ["okay from where he belongs to?", /Bengaluru, India.*doesn't specify his hometown/],
      ["Where was he born?", /doesn't specify his hometown or birthplace/],
      ["What did he study?", /Information Technology/],
    ]) {
      const answer = await ask([question]);
      assert.equal(answer.source, "portfolio", question);
      assert.match(answer.answer, expected, question);
      assert.match(answer.answer, /\/#profile/, question);
    }
    assert.match((await ask(["What is his home address?"])).answer, /couldn’t verify/);
    for (const question of ["What is his birth date?", "What's his D.O.B.?", "When was he born?"]) {
      const { answer } = await ask(["How old is he?", question]);
      assert.match(answer, /couldn’t verify/, question);
      assert.doesNotMatch(answer, /22 years old/, question);
    }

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
      const answer = assistant.technology === "React"
        ? "Yes. Rishabh has hands-on React experience, including the Twiggy Genie food ordering assistant."
        : fact === "spoken-languages" ? "Rishabh speaks Hindi and English."
        : "LegalMate sends uploaded documents through an extraction and summarization workflow.";
      const frame = content => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\r\n\r\n`;
      const wire = frame(fact.slice(0, 5)) +
        frame(`${fact.slice(5)} | ${answer}\nunknown-id | Invented award!\n${fact} | [Unsafe link](https://example.com)\n`) +
        "data: [DONE]\r\n\r\n";
      return new Response(new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder();
          for (let index = 0; index < wire.length; index += 7) controller.enqueue(encoder.encode(wire.slice(index, index + 7)));
          controller.close();
        },
      }));
    };
    assert.match((await ask(["Hi"])).answer, /^Hi!/);
    const greeting = await ask(["How are you?"]);
    assert.equal(greeting.source, "conversation");
    assert.match(greeting.answer, /thanks for asking/);
    assert.equal(calls, 0, "Greetings must not spend Groq quota");
    const languages = await ask(["Can he communicate in English?"]);
    assert.equal(languages.source, "live");
    assert.match(languages.answer, /^Rishabh speaks Hindi and English\./);
    const first = await ask(["How does LegalMate work?"]);
    assert.equal(first.source, "live");
    assert.match(first.answer, /\/projects\/legalmate/);
    assert.match(first.answer, /^LegalMate sends uploaded documents/);
    assert.doesNotMatch(first.answer, /Invented award|Unsafe link/);
    assert.equal((await ask(["How does LegalMate work?"])).source, "cached");
    assert.equal(calls, 2);
    const fit = await ask([fitQuestion]);
    assert.equal(fit.source, "live");
    assert.match(fit.answer, /^Yes\. Rishabh has hands-on React experience/);
    assert.match(fit.answer, /\[Twiggy Genie\]\(\/projects\/twiggy-genie\)/);
    assert.doesNotMatch(fit.answer, /Invented award|###/);
    assert.equal((await ask([fitQuestion])).source, "cached");
    assert.equal((await ask([fitQuestion], true)).source, "live");
    upstreamLimited = true;
    assert.equal((await ask(["Tell me about Article Forge"])).source, "faq");
    assert.equal((await ask(["Tell me about PARKLAB 3D"])).source, "faq");
    assert.equal(calls, 5);
    let throttled;
    for (let count = 0; count < 31; count++) {
      const result = await raw({ questions: ["Hi"] });
      await result.text();
      if (result.status === 429) { throttled = result; break; }
    }
    assert.equal(throttled?.headers.get("retry-after"), "60");
    assert.equal(calls, 5, "Repeated greetings and rejected requests never reach Groq");
    for (let count = 0; count < 5; count++) assert.equal(await reserveChatSlot("isolated-test-visitor", AbortSignal.timeout(1000)), true);
    assert.equal(await reserveChatSlot("isolated-test-visitor", AbortSignal.timeout(1000)), false);
  } finally {
    globalThis.fetch = nativeFetch;
    if (previousKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousKey;
    await new Promise(resolve => server.close(resolve));
  }
});
