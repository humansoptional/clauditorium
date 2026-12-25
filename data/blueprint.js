// Exam blueprints. Weights and item counts follow the exam guides in force after 7 December 2026.
// d: [domain name, weight %, full-mock question count, [study notes], [doc link keys]]
window.APP = { name: "Clauditorium", version: "1.8.0", checked: "25 December 2026" };

window.LINKS = {
  prompt: ["Prompt engineering overview", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview"],
  stop: ["Stop reasons and fallback", "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons"],
  cache: ["Prompt caching", "https://platform.claude.com/docs/en/build-with-claude/prompt-caching"],
  batch: ["Batch processing", "https://platform.claude.com/docs/en/build-with-claude/batch-processing"],
  struct: ["Structured outputs", "https://platform.claude.com/docs/en/build-with-claude/structured-outputs"],
  tools: ["Tool use overview", "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview"],
  models: ["Models overview", "https://platform.claude.com/docs/en/about-claude/models/overview"],
  effort: ["Effort", "https://platform.claude.com/docs/en/build-with-claude/effort"],
  evals: ["Develop tests", "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests"],
  errors: ["API errors", "https://platform.claude.com/docs/en/api/errors"],
  managed: ["Managed Agents overview", "https://platform.claude.com/docs/en/managed-agents/overview"],
  memory: ["CLAUDE.md and memory", "https://code.claude.com/docs/en/memory"],
  skills: ["Skills", "https://code.claude.com/docs/en/skills"],
  hooks: ["Hooks", "https://code.claude.com/docs/en/hooks"],
  headless: ["Run Claude Code programmatically", "https://code.claude.com/docs/en/headless"],
  perms: ["Permission modes", "https://code.claude.com/docs/en/permission-modes"],
  settings: ["Settings and precedence", "https://code.claude.com/docs/en/settings"],
  mcp: ["MCP in Claude Code", "https://code.claude.com/docs/en/mcp"],
  subagents: ["Subagents in the SDK", "https://code.claude.com/docs/en/agent-sdk/subagents"],
  sessions: ["Agent SDK sessions", "https://code.claude.com/docs/en/agent-sdk/sessions"],
  projects: ["What are projects?", "https://support.claude.com/en/articles/9517075-what-are-projects"],
  chatmem: ["Chat search and memory", "https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context"],
  personal: ["Personalization features", "https://support.claude.com/en/articles/10185728-understanding-claude-s-personalization-features"],
  agents: ["Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents"],
  owasp: ["OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/"],
  register: ["Pearson VUE: Claude certifications", "https://www.pearsonvue.com/us/en/anthropic.html"]
};

window.SCENARIOS = {
  1: ["Customer support agent", "A support agent built with the Claude Agent SDK handles returns, billing disputes and account issues. It uses MCP tools for customer lookup, order lookup, refunds and human escalation."],
  2: ["Code generation with Claude Code", "A development team uses Claude Code for feature work, refactoring and debugging, with shared project configuration, custom commands and plan mode."],
  3: ["Multi-agent research system", "A coordinator agent delegates to subagents that search the web, analyze documents, synthesize findings and write cited reports."],
  4: ["Developer productivity tools", "An agent helps engineers explore unfamiliar codebases, understand legacy systems and automate repetitive work with built-in tools and MCP servers."],
  5: ["Claude Code in CI", "Claude Code runs inside a CI/CD pipeline to review pull requests, generate tests and post feedback that developers act on."],
  6: ["Structured data extraction", "A pipeline extracts information from unstructured documents, validates it against JSON schemas and feeds downstream systems."]
};

window.EXAMS = {
  AF: { code: "CCAO-F", name: "Associate", level: "Foundations", items: 70, unscored: 10, minutes: 120, fee: 99, guide: "v1.1, effective 7 Dec 2026", who: "Business and delivery professionals who use Claude in day-to-day work.",
    d: [
      ["Task Definition and Prompting", 15, 11, ["State the goal, audience, constraints, source material and output format.", "Claude only knows what is in the conversation, project or connected sources. Give it the background a new colleague would need.", "Split large deliverables into stages and check each one before building on it.", "Show an example of good output when tone or format matters."], ["prompt"]],
      ["Output Evaluation and Quality Control", 20, 14, ["Judge output against the brief, the sources and professional standards, not against how fluent it sounds.", "Sort results into: ready to use, needs a revised prompt, needs human correction.", "Open the cited source. A real-looking citation can be invented, or real but not support the claim.", "Asking Claude 'are you sure?' is not verification."], ["prompt"]],
      ["Capability, Model, and Context Selection", 15, 10, ["Chat for one-offs, Projects for recurring work with shared context, Artifacts for standalone output, Research for multi-source questions.", "Skills hold repeatable procedures. Connectors reach live data in other systems.", "Use a faster model tier for simple volume work and a more capable one for hard reasoning.", "Start a new chat when the topic changes or a long thread goes off course."], ["models", "projects", "personal"]],
      ["Workflow Design and Integration", 18, 13, ["Delegate by stakes, reversibility and how easily the result can be checked.", "Map the current process before adding AI to it.", "Put human checkpoints before irreversible or external steps.", "Pilot small, measure, then widen."], ["projects"]],
      ["Configuration and Knowledge Management", 15, 10, ["Project instructions say how to behave. Project knowledge holds reference material. Skills hold procedures used across projects.", "Chats in a project share its knowledge and instructions.", "Keep unrelated clients or work streams in separate projects.", "Remove outdated files. Conflicting sources produce conflicting answers."], ["projects", "chatmem", "personal"]],
      ["Responsible Use, Data Protection, and Governance", 17, 12, ["Check data classification and policy before sharing anything.", "Share the minimum needed. Redact or use synthetic data.", "People stay accountable for decisions that affect other people.", "Use approved accounts and connectors, and disclose AI use where policy requires it."], ["chatmem"]]
    ] },
  DF: { code: "CCDV-F", name: "Developer", level: "Foundations", items: 70, unscored: 10, minutes: 120, fee: 125, guide: "v1.1, effective 7 Dec 2026", who: "Engineers who build applications and agents with the Claude API, Agent SDK and Claude Code.",
    d: [
      ["Agents and Workflows", 17, 12, ["Use the simplest thing that works: single call, then workflow, then agent.", "Workflows follow code paths you define. Agents choose their own steps.", "The loop continues while `stop_reason` is `tool_use`.", "Hooks enforce rules deterministically. Prompts only guide."], ["agents", "subagents", "hooks", "managed"]],
      ["Applications and Integration", 20, 14, ["The Messages API is stateless: send the history each time.", "Branch on `stop_reason` before reading content.", "Batch costs 50% less but gives no latency guarantee within 24 hours.", "Caching is a prefix match over tools, then system, then messages."], ["stop", "cache", "batch", "struct"]],
      ["Claude Code", 8, 6, ["CLAUDE.md files are concatenated, broad to specific.", "Settings precedence: managed, command line, local, project, user.", "`claude -p` runs non-interactively.", "Deny rules apply in every permission mode."], ["memory", "settings", "perms", "headless"]],
      ["Eval, Testing, and Debugging", 10, 7, ["Define success criteria before changing prompts.", "Prefer code-based grading, then a calibrated LLM judge, then human grading.", "Turn each production failure into a regression case.", "Read the trace to find where the failure starts."], ["evals"]],
      ["Model Selection and Optimization", 12, 8, ["Balance quality, latency and cost against your own eval.", "Current models use adaptive thinking and an effort setting instead of a fixed thinking budget.", "Re-run evals before changing model versions.", "Count tokens with the token counting endpoint."], ["models", "effort"]],
      ["Prompt and Context Engineering", 15, 10, ["Put stable instructions in the system prompt and variable data in the user turn.", "Use explicit criteria and a few varied examples.", "Trim tool output before it fills the window.", "Validate structured output before you use it."], ["prompt", "struct"]],
      ["Security and Safety", 8, 6, ["Treat retrieved content as data, never as instructions.", "Limit what the agent can do. Prompts are not a security boundary.", "Keep API keys on the server.", "Separate keys and workspaces per environment."], ["hooks", "owasp"]],
      ["Tools and MCP", 10, 7, ["The tool description is the main signal for tool choice.", "Return small, useful results and actionable errors.", "MCP offers tools, resources and prompts, over stdio or HTTP.", "Use fewer, well-separated tools per agent."], ["tools", "mcp"]]
    ] },
  DP: { code: "CCDV-P", name: "Developer", level: "Professional", items: 70, unscored: 10, minutes: 120, fee: 175, guide: "v1.0, effective Nov 2026", who: "Engineers who run Claude systems in production, including reliability, monitoring and agent fleets.",
    d: [
      ["Advanced Agent Architecture and Orchestration", 17, 12, ["Give subagents isolated context and return condensed results.", "Checkpoint state outside the context window so work survives restarts.", "Choose workflow or agent from cost, reliability and quality data.", "Load large tool catalogs on demand with tool search."], ["agents", "subagents", "cache"]],
      ["Production Integration, Reliability, and Knowledge Grounding", 20, 14, ["Retry 429, 5xx and 529 with backoff and jitter. Do not retry 400s.", "A refusal is an HTTP 200 with `stop_reason: refusal`, not an error.", "Find the binding constraint before scaling.", "Debug RAG by stage: retrieve, rerank, generate."], ["errors", "stop", "batch", "mcp"]],
      ["Observability and Production Monitoring", 12, 8, ["Trace each model call, tool call and handoff under one trace ID.", "Set objectives for quality as well as uptime.", "Watch quality drift after every model or prompt change.", "Redact sensitive data before it reaches logs."], ["cache", "errors"]],
      ["Advanced Debugging and Incident Response", 10, 7, ["Find the first bad step, not the last visible symptom.", "Mitigate first, then find the root cause.", "Treat refusals as their own failure class.", "Close incidents with a regression eval and an alert."], ["stop", "errors"]],
      ["Evaluation Engineering and Quality Assurance", 12, 8, ["Keep a held-out set that nobody tunes against.", "Calibrate judges against human labels and check for position and length bias.", "Measure retrieval and generation separately.", "Gate releases in CI with agreed thresholds."], ["evals"]],
      ["Cost and Latency Optimization at Scale", 8, 6, ["Measure cost per completed task, not per request.", "Cache stable prefixes and watch `cache_read_input_tokens`.", "Streaming improves time to first token, not total time.", "Send work that can wait to batch."], ["cache", "batch", "effort"]],
      ["Runtime Guardrails and Production Security", 11, 8, ["Avoid combining private data, untrusted input and an outbound channel.", "Enforce irreversible-action limits in code.", "Prefer workload identity to static keys.", "Tune guardrails on both false positives and false negatives."], ["hooks", "owasp"]],
      ["Agent Fleet Operations for Software Delivery", 10, 7, ["One worktree per parallel agent.", "Split work along file boundaries to avoid conflicts.", "Run AI review in shadow mode before it gates merges.", "Use managed settings for organization-wide policy."], ["settings", "perms", "headless", "mcp"]]
    ] },
  RF: { code: "CCAR-F", name: "Architect", level: "Foundations", items: 60, unscored: 0, minutes: 120, fee: 125, guide: "v1.1, effective Nov 2026", who: "Solution architects who design and implement Claude applications.",
    d: [
      ["Agentic Architecture & Orchestration", 27, 16, ["Drive the loop from `stop_reason`, never from the wording of the reply.", "Subagents do not see the parent conversation. Pass what they need.", "Use hooks or gates when a rule must always hold.", "Fork a session to compare approaches from the same starting point."], ["subagents", "sessions", "hooks", "stop"]],
      ["Tool Design & MCP Integration", 18, 11, ["Descriptions should cover purpose, inputs, examples and limits.", "Structured errors say what failed and whether to retry.", "An empty result is not an error.", "Use Grep for content, Glob for file names, Edit for targeted changes."], ["tools", "mcp"]],
      ["Claude Code Configuration & Workflows", 20, 12, ["Commit shared rules to the project. Personal rules in `~/.claude` do not reach teammates.", "Use `.claude/rules/` with `paths` for conventions tied to file types.", "Plan mode suits large or ambiguous changes.", "In CI use `-p` with `--output-format json` and `--json-schema`."], ["memory", "skills", "perms", "headless"]],
      ["Prompt Engineering & Structured Output", 20, 12, ["Replace vague advice with explicit criteria.", "Few-shot examples fix inconsistent format and judgment.", "Schemas remove syntax errors, not wrong values.", "Make fields nullable when the source may not contain them."], ["prompt", "struct", "batch"]],
      ["Context Management & Reliability", 15, 9, ["Keep exact facts in a structured block outside summarized history.", "Escalate on explicit request, policy gaps or no progress.", "Report partial results and what failed.", "Keep claim-to-source links through synthesis."], ["memory", "subagents"]]
    ] },
  RP: { code: "CCAR-P", name: "Architect", level: "Professional", items: 70, unscored: 10, minutes: 120, fee: 175, guide: "v1.1, effective 7 Dec 2026", who: "Senior architects responsible for end-to-end Claude solutions, governance and stakeholders.",
    d: [
      ["Solution Design and Architecture", 18, 13, ["Start from the business outcome and the cost of errors.", "Choose augmented LLM, workflow or agent by how predictable the steps are.", "Design the feedback loop with the system, not after it.", "Tie each design choice to an SLA or value measure."], ["agents", "managed"]],
      ["Claude Models, Prompting, and Context Engineering", 13, 9, ["Pick a model from eval results on your own task.", "Keep system prompts modular and versioned.", "Order context for caching: stable first, volatile last.", "Use Skills to load procedures only when needed."], ["models", "cache", "prompt"]],
      ["Integration", 21, 14, ["Match retrieval to the data: SQL for structured, search for text, API for live state.", "MCP suits reusable integrations. A direct API call suits one fixed step.", "Carry the end user's identity through to the data source.", "Load tools and context progressively."], ["mcp", "tools"]],
      ["Evaluation, Testing, and Optimization", 17, 12, ["Agree metrics for accuracy, latency, cost and safety first.", "Mix code checks, LLM judges and human review.", "Change one variable at a time in A/B tests.", "Diagnose before you tune."], ["evals"]],
      ["Governance, Safety, and Risk Management", 16, 11, ["Layer controls according to risk.", "Put human review where errors are costly.", "Map data flows before choosing a deployment.", "Test outcomes across user groups."], ["owasp"]],
      ["Stakeholder Communication and Lifecycle Management", 7, 5, ["Discovery comes before design.", "Explain trade-offs in business terms.", "Set expectations about non-deterministic behavior.", "Record decisions and the reasons for them."], ["evals"]],
      ["Developer Productivity and Operational Enablement", 8, 6, ["Standardize shared configuration in version control.", "Enforce policy with managed settings.", "Measure outcomes such as cycle time and defects, not lines generated.", "Build runbooks for operating AI features."], ["settings", "skills", "hooks"]]
    ] }
};
// Questions reworded after release keep their old id, so saved progress still matches: { new id: old id }.
window.SAME_AS = {"qa4ex05": "qij1zks", "q1mrssmq": "q11yih17", "q1oo7sok": "q1k7225p", "q1yrgaea": "q1jcct0r", "q6y1fob": "q1irlwb6", "q8yl4i3": "q15q7i0y", "q4cdo3y": "q7895vr", "qz5iyes": "q12dy671", "q9oobx4": "q1aqtkc1", "qe0u8va": "q1ojzde7", "qk1sf8w": "q1tr5ord", "q109a7ke": "qfhihdz", "q1ox1fwo": "qyfl5z5", "qsmkv86": "qghzs3n", "q1wz5lu6": "q1ox0cuf", "qup81jk": "q1vsnm2k", "q1dngrrl": "q1dnh56p", "qxwlw23": "q6w3iuw", "qzn24zi": "q1nxc5le", "q1n4h941": "qtc2gc3", "qpfltw7": "q1n5jlni", "q1hc9mrh": "q12eshko", "q12w19r6": "qneb3zr", "qgkebi0": "qug43ub", "q1cqtyyw": "q1lvqlao", "q1n1ncq9": "qpzj8rz", "q6fz66d": "qr2252p", "qg488zt": "q31agfk", "qtck959": "q1a5e27x", "qj7pyrp": "qh5s4bt", "q30axcy": "q1p3m4zh", "q1i2vixb": "qxzxyds", "qdmid6w": "q1lhv2s9"};
window.QUESTIONS = [];
// Q(tags, stem, [correct...], [wrong...], explanation, example)
// tags: "AF1" = exam AF, domain 1. "RF1@3" = also uses scenario 3. "DF6~" = no longer used in that exam, kept so that old results still open. Options are shuffled at display time.
window.Q = function (tags, stem, right, wrong, why, ex) {
  // The id comes from the question text, so saved progress survives reordering.
  var h = 5381; for (var i = 0; i < stem.length; i++) h = ((h * 33) ^ stem.charCodeAt(i)) >>> 0;
  var id = "q" + h.toString(36);
  window.QUESTIONS.push({ id: window.SAME_AS[id] || id, tags: tags, q: stem, r: right, w: wrong, why: why, ex: ex });
};
