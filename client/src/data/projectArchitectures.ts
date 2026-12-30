export type ArchitectureRole = "interface" | "service" | "processing" | "model" | "data" | "output" | "hardware";

export interface ArchitectureComponent {
  name: string;
  technology: string;
  role: ArchitectureRole;
  /** Column and lane in the wide layout. The compact layout transposes these. */
  position: [stage: number, lane: number];
  description: string;
  source: string;
}

export interface ProjectArchitecture {
  branch: "main" | "master";
  components: Record<string, ArchitectureComponent>;
  connections: ReadonlyArray<[from: string, to: string, label: string]>;
}

export const projectArchitectures: Record<string, ProjectArchitecture> = {
  "twiggy-genie": {
    branch: "main",
    components: {
      chat: { name: "Genie chat", technology: "Next.js · React", role: "interface", position: [0, 0], description: "Diners can ask for dishes, refine a search in another language and review the cart beside the conversation.", source: "src/frontend/components/layout/AppShell.tsx" },
      agent: { name: "Dialogue manager", technology: "TypeScript · Groq", role: "model", position: [1, 0], description: "Genie combines each message with the profile and conversation state. Groq can interpret free-form requests, while built-in rules also support typed chat without a model key.", source: "src/backend/application/agent/genie.ts" },
      client: { name: "External clients", technology: "MCP over HTTP", role: "interface", position: [1, 1], description: "An authenticated MCP client can access the same ordering tools as the assistant through the HTTP endpoint.", source: "src/app/mcp/route.ts" },
      tools: { name: "Ordering tools", technology: "15 MCP tools", role: "service", position: [2, 0.5], description: "The tool contracts cover actions such as searching for dishes, changing the cart, previewing the bill and placing an order.", source: "src/shared/contracts/mcp-tools.ts" },
      commerce: { name: "Commerce service", technology: "TypeScript", role: "service", position: [3, 0.5], description: "Web routes and tools share the same menu, dietary checks, cart and order logic.", source: "src/backend/application/commerce/commerce-service.ts" },
      checkout: { name: "Checkout approval", technology: "PostgreSQL", role: "data", position: [4, 0.5], description: "The server verifies the confirmation against the current cart version and bill before saving an order. An expired or changed preview requires a fresh review.", source: "src/backend/application/checkout/checkout-service.ts" },
    },
    connections: [["chat", "agent", "Interpret the message in context"], ["agent", "tools", "Call a tool in memory"], ["client", "tools", "Call a tool over HTTP"], ["tools", "commerce", "Run the requested menu or cart action"], ["commerce", "checkout", "Verify approval before saving the order"]],
  },
  legalmate: {
    branch: "master",
    components: {
      ui: { name: "Document workspace", technology: "React", role: "interface", position: [0, 0.5], description: "The browser uploads a document and requests analysis and a summary using the document ID. The workspace also exposes document history.", source: "frontend1/package.json" },
      api: { name: "Document routes", technology: "Express · Multer", role: "service", position: [1, 0.5], description: "Express mounts the document routes under /api/docs. Multer handles the multipart file before the upload controller runs.", source: "legal-backend2/src/routes/documentRoutes.js" },
      text: { name: "Text extraction", technology: "pdf-parse · Mammoth", role: "processing", position: [2, 0], description: "The upload controller extracts text from the uploaded PDF, DOCX, or plain-text file before saving the document and its metadata.", source: "legal-backend2/src/services/textExtractionService.js" },
      store: { name: "Document records", technology: "MongoDB · Mongoose", role: "data", position: [3, 0], description: "MongoDB holds extracted text and file metadata. Analysis and summary handlers load a saved record by ID and update it with their results.", source: "legal-backend2/src/controllers/documentController.js" },
      entities: { name: "Classify & extract", technology: "Compromise NLP", role: "processing", position: [4, 0], description: "The analysis handler classifies stored text and extracts highlights using the analysis service, then saves those fields to the document record.", source: "legal-backend2/src/services/analysisService.js" },
      model: { name: "Generate summary", technology: "Together AI · Mixtral", role: "model", position: [4, 1], description: "The summary handler passes the stored text to Together AI's Mixtral 8x7B Instruct model and saves the returned summary.", source: "legal-backend2/src/services/openaiService.js" },
    },
    connections: [["ui", "api", "Upload or request a document action"], ["api", "text", "Pass the uploaded file to the extractor"], ["text", "store", "Save text and file metadata"], ["store", "entities", "Read stored text for analysis"], ["store", "model", "Read stored text for summarization"]],
  },
  "accident-detection": {
    branch: "main",
    components: {
      app: { name: "Upload & preview", technology: "Streamlit · Python", role: "interface", position: [0, 0], description: "The app accepts an image upload, previews it, invokes the detector, and displays the returned status and explanation.", source: "app.py" },
      lookup: { name: "Hospital lookup", technology: "Google Places API", role: "service", position: [0, 1], description: "At startup, the app looks up nearby hospitals using configured coordinates. The alert branch uses the first result when the list is nonempty.", source: "services/hospital_service.py" },
      detector: { name: "Image analysis", technology: "Gemini · LangChain", role: "model", position: [1, 0], description: "The detector sends the image to a Gemini vision model and parses a structured accident status and explanation.", source: "services/accident_detector.py" },
      gate: { name: "Alert decision", technology: "Python", role: "processing", position: [2, 0.5], description: "The app attempts an alert only when the detector returns Yes and the startup hospital lookup produced a result.", source: "app.py#L127-L151" },
      sms: { name: "Send SMS", technology: "Twilio", role: "output", position: [3, 0.5], description: "The messaging service receives text containing the configured coordinates and selected hospital details. The app reports success or failure.", source: "services/sms_service.py" },
    },
    connections: [["app", "detector", "Analyze uploaded image"], ["detector", "gate", "Check detection status"], ["lookup", "gate", "Supply startup hospital results"], ["gate", "sms", "Send only on positive detection with a hospital result"]],
  },
  "ai-blog-agent": {
    branch: "main",
    components: {
      input: { name: "Writing brief", technology: "Streamlit · CLI", role: "interface", position: [0, 0], description: "The web and command-line entry points collect the topic, tone, audience, and target word count for an agent run.", source: "streamlit_app.py" },
      search: { name: "Google Search", technology: "Grounding tool", role: "service", position: [0, 1], description: "The pipeline configures a Google Search tool for gathering context during research.", source: "tools/google_search_tool.py" },
      research: { name: "Research agent", technology: "Google ADK · Gemini", role: "model", position: [1, 0.5], description: "Research runs first. The orchestrator truncates the research output before passing it into subsequent prompts.", source: "main.py#L112-L140" },
      draft: { name: "Outline & draft", technology: "Google ADK · Gemini", role: "model", position: [2, 0.5], description: "The outline agent organizes the research into a plan. The draft agent uses the plan and the writing brief to produce an article.", source: "main.py#L130-L151" },
      revise: { name: "Critique & SEO", technology: "Google ADK · Gemini", role: "model", position: [3, 0.5], description: "The critic reviews the draft. The SEO agent receives the draft and critique to produce the final text.", source: "main.py#L153-L172" },
      evaluate: { name: "Evaluate article", technology: "Google ADK · Gemini", role: "output", position: [4, 0.5], description: "A separate evaluator reviews the final text. The pipeline logs that evaluation and returns the refined article.", source: "main.py#L174-L194" },
    },
    connections: [["input", "research", "Start from the writing brief"], ["search", "research", "Provide research context"], ["research", "draft", "Pass compacted research to the outline agent"], ["draft", "revise", "Review and refine the draft"], ["revise", "evaluate", "Evaluate the final article"]],
  },
  "india-through-time": {
    branch: "main",
    components: {
      collection: { name: "Historical records", technology: "TypeScript data", role: "data", position: [0, 0.5], description: "Typed local records store the event hierarchy and the sources that support the timeline and reading views.", source: "src/app/page.tsx" },
      compile: { name: "Timeline compiler", technology: "Next.js · TypeScript", role: "processing", position: [1, 0], description: "The homepage compiles the historical collection with scene presentations. The compiler validates references and builds the ordered timeline and weighted scene positions.", source: "src/lib/content/compile.ts" },
      reader: { name: "Chapter readers", technology: "Next.js", role: "interface", position: [1, 1], description: "The reading view renders historical material and sources separately from the animated journey.", source: "src/app/read/page.tsx" },
      timeline: { name: "Timeline experience", technology: "React", role: "interface", position: [2, 0], description: "The client timeline receives the compiled model. Event navigation and scrolling use the same timeline positions.", source: "src/components/timeline/timeline-experience.tsx" },
      scenes: { name: "Scene transitions", technology: "GSAP · ScrollTrigger", role: "output", position: [3, 0], description: "ScrollTrigger partitions the journey into opening and historical scenes. Scene controllers update the experience as the visitor scrolls.", source: "src/components/timeline/timeline-experience.tsx" },
    },
    connections: [["collection", "compile", "Validate events and combine them with presentations"], ["collection", "reader", "Render events and sources in the reading view"], ["compile", "timeline", "Supply the compiled timeline model"], ["timeline", "scenes", "Drive scene state from the shared scroll position"]],
  },
  "parklab-3d": {
    branch: "main",
    components: {
      keyboard: { name: "Keyboard", technology: "Browser input", role: "interface", position: [0, 0], description: "Arrow keys control acceleration, braking, and steering. Keyboard controls work without the optional joystick.", source: "src/input.ts" },
      joystick: { name: "Joystick", technology: "ESP32 · Web Serial", role: "hardware", position: [0, 1], description: "The ESP32 firmware reads the analog joystick and sends commands over USB. The browser connects through Web Serial and forwards the decoded input to the controller.", source: "esp32/esp32_joystick/esp32_joystick.ino" },
      input: { name: "Input controller", technology: "TypeScript", role: "processing", position: [1, 0.5], description: "The controller normalizes keyboard and recent serial input into throttle and steering values that the driving loop can read.", source: "src/input.ts" },
      physics: { name: "Driving simulation", technology: "TypeScript", role: "processing", position: [2, 0.5], description: "The game loop reads the controller, integrates vehicle movement and steering, and applies collision checks against the parking lot.", source: "src/main.ts" },
      scene: { name: "Parking scene", technology: "Three.js · WebGL 2", role: "output", position: [3, 0], description: "The renderer updates the vehicle and renders the procedural parking lot from the selected chase or overhead camera.", source: "src/main.ts" },
      score: { name: "Parking validation", technology: "TypeScript", role: "output", position: [3, 1], description: "The game checks the bay, alignment, speed, and level direction requirement before confirming parking and completing the challenge.", source: "src/main.ts" },
    },
    connections: [["keyboard", "input", "Read pressed keys"], ["joystick", "input", "Decode joystick commands from USB serial"], ["input", "physics", "Supply throttle and steering"], ["physics", "scene", "Render the updated vehicle state"], ["physics", "score", "Evaluate the current parking state"]],
  },
  "article-forge": {
    branch: "master",
    components: {
      studio: { name: "Editorial studio", technology: "React", role: "interface", position: [0, 0], description: "The studio creates or generates drafts, edits Markdown, and changes publication status using the editorial API.", source: "README.md#routes" },
      library: { name: "Public library", technology: "React", role: "interface", position: [0, 1], description: "The library searches published articles and loads individual stories by slug from the public API.", source: "README.md#routes" },
      editor: { name: "Editorial API", technology: "Express · Zod", role: "service", position: [1, 0], description: "The editorial endpoints create, edit, generate, and delete articles. A Gemini-generated article is initially stored as a draft.", source: "server/routes.ts" },
      public: { name: "Public article API", technology: "Express", role: "service", position: [1, 1], description: "The public listing queries published articles only. The slug endpoint returns 404 when the record is missing or unpublished.", source: "server/routes.ts#L29-L51" },
      model: { name: "Optional drafting", technology: "Google Gemini", role: "model", position: [2, 0], description: "With an API key configured, the generation endpoint calls Gemini for draft content. Manual drafting is available without Gemini.", source: "server/gemini.ts" },
      storage: { name: "Article storage", technology: "PostgreSQL or memory", role: "data", position: [2, 1], description: "Express uses an interchangeable storage interface. A configured connection selects PostgreSQL through Drizzle. Otherwise the process uses in-memory storage.", source: "server/storage.ts" },
    },
    connections: [["studio", "editor", "Create, edit, or publish an article"], ["library", "public", "Search or read published articles"], ["editor", "model", "Request optional AI-assisted drafting"], ["editor", "storage", "Read and write editorial records"], ["public", "storage", "Read published records"]],
  },
};
