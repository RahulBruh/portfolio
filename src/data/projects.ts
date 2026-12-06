export type Project = {
  id: string;
  title: string;
  tag: string;
  shortDesc: string;
  description: string;
  img: string;
  img2?: string;
  tech: string[];
  github?: string;
  /** Live demo URL, shown as a "Live demo" button on the project page. */
  demo?: string;
  /** Full, uncropped architecture diagram shown in its own section on the project page. */
  architecture?: string;
  highlights: string[];
  /** Overrides the default `/projects/[id]` link — for projects with their own dedicated route. */
  href?: string;
};

export const PROJECTS: Project[] = [
  {
    id: "deep-research-agent",
    title: "LangGraph Deep Research Agent",
    tag: "Multi-Agent AI · Dec 2026",
    shortDesc:
      "Seven LangGraph agents split a research question into tasks, research them in parallel across the web, a vector DB and live World Bank data, check each other's work, and write a cited report.",
    description:
      "A multi-agent deep research system built with LangGraph. A supervisor turns the question into a research brief, a planner splits it into tasks, and three specialist researchers work on them in parallel: a web researcher (Wikipedia and arXiv), a RAG researcher over a Chroma vector database, and a data analyst that pulls World Bank series and computes figures in Python. A judge checks every finding against its cited sources and sends gaps back to the planner for another round when the evidence is weak; once it passes, a writer produces a markdown report with numbered citations. It runs on Claude or OpenAI models and was benchmarked against a single-agent baseline on the same questions.",
    img: "/assets/deep-research-agent.svg",
    architecture: "/assets/deep-research-agent-architecture.svg",
    tech: [
      "LangGraph",
      "Python",
      "Claude API",
      "OpenAI API",
      "Pydantic",
      "ChromaDB",
      "World Bank API",
      "SQLite",
      "pytest",
    ],
    github: "https://github.com/RahulBruh/deep-research-agent",
    highlights: [
      "Built a 7-agent LangGraph graph: a supervisor writes the research brief, a planner splits it into up to 5 tasks, and Send() fans them out to web, RAG and data researchers that run in parallel and merge results through state reducers. A judge sends gaps back to the planner for up to 3 rounds before a writer produces the cited report.",
      "Kept claims grounded: findings may only cite source ids that exist in the graph state, the data analyst lets the LLM choose World Bank series and operations (latest, % change, CAGR, mean, ratio) while Python computes every number, and the judge rejects any claim whose numbers don't appear in the cited result within 1%. In the demo run it rejected 19 findings in the first round.",
      "Benchmarked against a single-agent baseline on 15 questions (12 text, 3 data) with gpt-5 and gpt-5-mini: accuracy rose from 47% to 67% (text 7/12 → 8/12, data 0/3 → 2/3), at 38,989 vs. 2,356 mean tokens, $0.16 vs. $0.01 per question, and 167 s vs. 12 s median latency.",
      "Made it hold up against real APIs: a per-host throttle with retry and backoff keeps parallel branches within Wikipedia and arXiv rate limits, SQLite checkpointing resumes interrupted runs, every agent's tokens and cost are tracked, a provider switch runs Claude or OpenAI (retrying when a reasoning model exhausts its output budget), and 27 pytest tests run the graph on a scripted fake LLM.",
    ],
  },
  {
    id: "campus-pilot",
    title: "Campus Pilot",
    tag: "Full-Stack / AI · Nov 2026",
    shortDesc:
      "A college productivity app with an AI study assistant: class schedule, assignments and weighted grades, plus cited answers from your own course documents.",
    description:
      "A college productivity app that keeps courses, the weekly class schedule, assignments and weighted grades in one place, with an AI study assistant on top. Students upload lecture notes and syllabi; the app indexes them for retrieval-augmented chat with cited answers, imports deadlines from a syllabus through a propose-review-confirm flow, and generates quizzes and spaced-repetition flashcards. An MCP server exposes the same data to AI assistants. The live demo gives every visitor a private sample semester that is deleted after 24 hours.",
    img: "/assets/campus-pilot.png",
    tech: [
      "Python",
      "FastAPI",
      "PostgreSQL",
      "pgvector",
      "Claude API",
      "React",
      "TypeScript",
      "Tailwind",
      "Docker",
      "Vercel",
    ],
    github: "https://github.com/RahulBruh/campus-pilot",
    demo: "https://campus-pilot-six.vercel.app/demo",
    highlights: [
      "Built a full-stack student planner (FastAPI, SQLAlchemy 2, Alembic, PostgreSQL; React 19, TypeScript, TanStack Query) for courses, class meetings, assignments and weighted grades. Every lookup joins through course ownership, so another user's resources return 404, and grades use Decimal math that leaves ungraded work out instead of counting it as zero.",
      "Implemented RAG over uploaded PDFs and notes: magic-byte upload checks, page-aware chunking, local bge-small embeddings (384-d) in a pgvector HNSW index with the owner filter inside the vector query, and Claude answers whose [n] citations are dropped server-side unless they point at a chunk that was actually retrieved.",
      "Made syllabus import propose → review → confirm: the model extracts assignments and grade weights, ambiguous dates become null with a warning instead of a guess, and re-imports dedupe on title and due date. Quizzes and flashcards are generated from course material, with SM-2-style review scheduling.",
      "Deployed a public demo on Vercel (Vite frontend plus the FastAPI API as a container service, Neon Postgres) that creates a seeded sandbox account per visitor in about 2 seconds, stores uploads in Postgres so the container stays stateless, and caps AI requests per visitor and per day; 48 pytest tests run against a real Postgres with a fake LLM and embedder.",
    ],
  },
  {
    id: "rubiks-cube-solver",
    title: "Rubik's Cube Solver",
    tag: "Algorithms / C++ · Nov 2026",
    shortDesc:
      "Kociemba's two-phase algorithm in C++17, compiled to WebAssembly: scramble, solve and replay any cube in about 20 moves, right in the browser.",
    description:
      "A Rubik's Cube solver written from scratch in C++17 with no dependencies. Phase 1 uses IDA* to bring the cube into the subgroup G1 = <U, D, R2, L2, F2, B2>, guided by corner-twist, edge-flip and slice-edge coordinates. Phase 2 finishes the cube using only G1 moves. Both phases prune with breadth-first-search distance tables, and the search keeps improving until it reaches a target length or a time budget. The same C++ is compiled with Emscripten and runs in a Web Worker behind the 3D interface above, so the solving happens in your browser.",
    img: "/assets/rubiks-cube-solver.svg",
    tech: ["C++17", "IDA*", "WebAssembly", "Emscripten", "JavaScript", "CSS 3D", "Web Workers", "GitHub Actions"],
    github: "https://github.com/RahulBruh/rubiks-cube-solver",
    highlights: [
      "Implemented Kociemba's two-phase algorithm with six move tables and four BFS pruning tables (about 4 million entries, built in roughly 270 ms). Across 500 uniformly random cubes it averaged 19.89 moves with a 23 ms median search, solved 91% in 20 moves or fewer, and never needed more than 21.",
      "Added an exact IDA* pre-search for scrambles of up to 7 moves that reuses the phase-1 bound as an admissible heuristic. Short scrambles now come back provably optimal (R U R' U' returns U R U' R', not 11 moves), and on a fully scrambled cube the pre-search stops at the root for free.",
      "Compiled the engine to WebAssembly (53 KB) and ran it in a Web Worker, so building the tables and searching never stall the CSS-3D cube animation. The UI supports random-state scrambles, step-through playback, keyboard turns, and a paint mode that rejects impossible cubes with a specific reason: a twisted corner, a flipped edge, or a parity error.",
      "Tested correctness on two independent models: about 4 million C++ checks, plus a JavaScript sticker model built from 3D rotations that CI checks against the native CLI on 200 random sequences and against the wasm build on 100 solves.",
    ],
  },
  {
    id: "cpp-order-book",
    title: "C++ Limit Order Book & Matching Engine",
    tag: "Systems / C++ · Nov 2026",
    shortDesc:
      "A C++20 matching engine with price-time priority, O(1) cancels and zero heap allocations on the hot path, compiled to WebAssembly so you can trade against it in the browser.",
    description:
      "A single-instrument limit order book written in C++20. It supports limit, market and IOC orders with partial fills, cancels and modifies, and reports every accept, reject, trade, cancel and modify through a listener that is a template parameter, so the calls inline. All the matching logic lives once in OrderBook<Levels, Listener>, and two price-level stores plug into it: a std::map baseline and a tick-indexed array with a 64-bit occupancy bitset. A randomized differential test checks both against a deliberately naive reference book. The same headers are compiled unchanged to a 62 KB WebAssembly module for the demo above.",
    img: "/assets/cpp-order-book.svg",
    tech: ["C++20", "Data Structures", "WebAssembly", "CMake", "GoogleTest", "ASan/UBSan", "GitHub Actions"],
    github: "https://github.com/RahulBruh/cpp-order-book",
    highlights: [
      "Built price-time priority matching for limit, market and IOC orders, with intrusive FIFO queues for O(1) cancels from anywhere in a queue, a fixed-capacity object pool and an open-addressing id map, so the tick-array book makes zero heap allocations on the hot path (checked by a test that counts operator new).",
      "Replaced std::map price levels with a tick-indexed array and a 64-bit occupancy bitset, raising throughput to 58–63M msgs/s vs 45–50M (1.22–1.33x) on a 5M-message replay against a book of about 5,000 orders.",
      "Verified correctness with 57 GoogleTest tests and a differential test that replays about 1.15M random operations into both books and a naive reference book, requiring identical event streams after every operation, all run under ASan/UBSan on GCC and Clang in GitHub Actions.",
      "Compiled the engine to WebAssembly with clang and wasm-ld and built an interactive book on top of it: a depth ladder showing each level's queue, order entry, modify and cancel, simulated order flow, and an in-browser benchmark whose trade counts match the native build exactly on the same seed.",
    ],
  },
  {
    id: "skills-support-agent",
    title: "Skills-Driven Support Agent",
    tag: "Agentic AI · Oct 2026",
    shortDesc:
      "A player-support triage agent where every domain is a declarative SKILL.md file — add or change a support area without touching code.",
    description:
      "A plug-and-play player-support triage agent built with LangGraph and Claude. Each support domain (billing, account recovery, bug reports, connectivity) is a markdown SKILL.md file that defines its intake questions, business rules, escalation policy, tool allow-list and persona; the graph itself holds no domain knowledge. Requirements came first: a BRD, user stories, workflow maps and design decisions were committed before any code, and the backlog was tracked as GitHub Issues and milestones.",
    img: "/assets/skills-support-agent.svg",
    tech: [
      "LangGraph",
      "Claude API",
      "Python",
      "MCP (FastMCP)",
      "Pydantic",
      "GitHub Actions",
      "uv",
    ],
    github: "https://github.com/RahulBruh/skills-support-agent",
    highlights: [
      "Designed a domain-agnostic LangGraph pipeline (route → intake → ask → act → decide) where all business logic lives in declarative SKILL.md files; the connectivity domain was added in a single 25-line markdown file with zero Python changes.",
      "Cut tokens per task by 72% (26,468 → 7,400) and cost per task by 65% ($0.0292 → $0.0102) by rewriting skills concisely and switching to progressive disclosure, where the router sees only skill descriptions and the full skill loads after routing, while decision accuracy held at 86.8% → 92.5% across 53 labeled cases (overlapping 95% CIs, so no regression rather than a proven gain).",
      "Exposed ticket, account, purchase-history, knowledge-base and service-status lookups as five shared MCP tools, with each skill's allow-list enforced by the engine; the same server works with Claude Desktop, Claude Code or any MCP client.",
      "Wrote the planning artifacts before code: a business requirements document, user stories, workflow maps and ADRs, with work tracked through 15 GitHub issues across milestones.",
    ],
  },
  {
    id: "agent-eval-harness",
    title: "Agent Evaluation & Benchmarking Harness",
    tag: "AI Evaluation · Oct 2026",
    shortDesc:
      "A benchmarking CLI that runs labeled tasks across agent configs and reports accuracy, tokens, cost and latency — with a regression gate for CI.",
    description:
      "A benchmarking harness (the `evalh` CLI) that runs the same 60 hand-labeled triage cases across a matrix of model × skill set × context-loading mode, scores each decision deterministically, and reports accuracy with Wilson 95% intervals alongside tokens, cost and latency per task. It evaluates the skills-support-agent and produced the numbers behind its 72% token reduction, including a 2×2 ablation that separates the effect of each change.",
    img: "/assets/agent-eval-harness.svg",
    tech: [
      "Python",
      "Claude API",
      "Pydantic",
      "YAML datasets",
      "GitHub Actions",
      "pytest",
      "uv",
    ],
    github: "https://github.com/RahulBruh/agent-eval-harness",
    highlights: [
      "Built a 60-case labeled dataset spanning billing, account recovery, bug reports, connectivity, out-of-scope, multi-intent, multi-turn and prompt-injection cases, with labels derived from skill rules and mock backend data (never model output) and a changelog recording every label change.",
      "Ran a 2×2 ablation on Claude Haiku 4.5 isolating the two optimizations: progressive loading alone cut tokens 61.6%, concise skill files alone 49.9%, and both together 72.0% — nearly all of it input tokens, with output flat.",
      "Used the evals to find real problems: a routing regression introduced by the token optimization (billing questions like “Do you accept PayPal?” fell through to human escalation), ambiguous business rules tightened before any model run, and a 3-case run-to-run swing at temperature 0 that motivated reporting every accuracy figure with a confidence interval.",
      "Implemented run / compare / baseline / gate / cases commands with an on-disk cache keyed by an agent code + skills + data fingerprint, results exported as JSON, Markdown and HTML reports, and a gate command that exits non-zero on regression for use as a pull-request check.",
    ],
  },
  {
    id: "transaction-nlp",
    title: "Transaction NLP: Merchant Matching & Categorization",
    tag: "NLP / Machine Learning · Oct 2026",
    shortDesc:
      "Turns messy card-statement lines like “SQ *BLUE BOTTLE COFFEE 4471” into a merchant and spend category, and sends the predictions it isn't sure about to a human.",
    description:
      "An NLP pipeline for card-transaction descriptors. A seeded generator produces synthetic statement lines for 80 merchants in 10 categories, with the noise real statements carry: processor prefixes, order references, store numbers, locations, typos and network truncation. A cleaning step normalizes them and derives engineered features. Merchants are resolved against a directory with fuzzy matching, sentence embeddings or a hybrid, and categories come from a TF-IDF + logistic regression baseline or a fine-tuned DistilBERT. The split is by merchant, so the headline number measures generalization to merchants the model has never seen, not memorization. All data is synthetic, and a model card covers intended use, limitations and escalation.",
    img: "/assets/transaction-nlp.svg",
    tech: [
      "Python",
      "PyTorch",
      "Hugging Face Transformers",
      "scikit-learn",
      "RapidFuzz",
      "sentence-transformers",
      "FastAPI",
      "GitHub Actions",
    ],
    github: "https://github.com/RahulBruh/transaction-nlp",
    highlights: [
      "Fine-tuned DistilBERT for 10-way spend categorization: 45.3% ± 3.1% accuracy on unseen merchants across 3 seeds vs. 17.6% for a word + char n-gram TF-IDF and engineered-feature logistic regression baseline (chance is 10%). Both models score about 99–100% on merchants seen in training, which is why the split is by merchant.",
      "Compared merchant resolution methods on 800 heavily corrupted descriptors (two typos, a dropped word, aggressive truncation): RapidFuzz fuzzy matching reached 95.9% top-1, a fuzzy + embedding hybrid 92.4%, and MiniLM sentence embeddings alone 57.8%, while fuzzy matching was also about 10× faster.",
      "Built escalation into the pipeline: a confident directory match supplies the category, otherwise the classifier does, and any prediction under the confidence threshold is flagged needs_review. At a 0.8 threshold, DistilBERT auto-accepts 39% of unseen-merchant lines at 80% accuracy and routes the rest to review.",
      "Served it through a FastAPI /categorize endpoint that returns the cleaned text, source and confidence for every result, with 21 pytest tests, a GitHub Actions workflow, and one seeded command that rebuilds the data, models and results report.",
    ],
  },
  {
    id: "textbook-graphrag",
    title: "Textbook GraphRAG Assistant",
    tag: "RAG / Knowledge Graphs · Sep 2026",
    shortDesc:
      "A GraphRAG pipeline over Computer Organization & Architecture course chapters, answering exam-style questions with cited, textbook-grounded responses.",
    description:
      "A hands-on build of Microsoft GraphRAG, run on local and cloud models through Ollama. An LLM extracts entities and relationships from the source text into a knowledge graph, Leiden community detection clusters related concepts, and each community gets an LLM-written summary report. I first indexed an Enron email sample to learn how the pipeline behaves, then a separate project over Computer Organization & Architecture course chapters, a subject I can check answers against myself. I documented every step, and every bug I fixed, in a step-by-step quickstart guide.",
    img: "/assets/textbook-graphrag.svg",
    tech: [
      "Python",
      "Microsoft GraphRAG",
      "Ollama",
      "LanceDB",
      "Knowledge Graphs",
      "Leiden Clustering",
      "pandas / Parquet",
    ],
    github: "https://github.com/RahulBruh/graphrag-quickstart",
    highlights: [
      "Built a GraphRAG index over Computer Organization & Architecture course chapters: converted the source documents to text (python-docx, pdfplumber), had an LLM extract concepts and their relationships into a knowledge graph, and stored the embeddings in LanceDB for retrieval.",
      "Compared global search, which answers from community summary reports, with local search, which answers from entity and relationship neighborhoods. Global search handled broad cross-document questions, local search returned grounded specifics, and both cited the graph records they came from.",
      "Checked that Leiden community detection produced a real multi-level hierarchy on a 320-email Enron sample, tracing level-0 reports up to their parent summaries; the original 3-file toy corpus had collapsed into a single flat community.",
      "Diagnosed an Ollama Cloud “too many concurrent requests” failure during graph extraction and fixed it by tuning concurrency and async mode, then corrected wrong CLI flags in the guide after they failed against the real CLI.",
    ],
  },
  {
    id: "stripe-self-healing-api",
    title: "Self-Maintaining Stripe API",
    tag: "Multi-Agent AI · Aug 2026",
    shortDesc:
      "A multi-agent pipeline that detects Stripe API breaking changes, fixes affected code, and opens a PR — inspired by YC's Request for Startups on self-sustaining APIs.",
    description:
      "Inspired by Y Combinator's Request for Startups theme on self-sustaining APIs — the idea that API providers shouldn't just announce breaking changes, they should apply the fixes. Built a 5-agent pipeline (Planning, Retriever, Synthesizer, Critic/Verifier, Orchestrator) that watches Stripe's API changelog, finds every affected call site in a codebase, drafts a fix, verifies it by running the codebase's real test suite in a sandbox, and opens a human-reviewed pull request.",
    img: "/assets/stripe-self-maintaining-api-logo.png",
    tech: [
      "Claude API",
      "Python",
      "ChromaDB",
      "SQLite",
      "AST",
      "Docker",
      "GitHub CLI",
      "Stripe SDK",
    ],
    github: "https://github.com/RahulBruh/stripe-self-maintaining-api",
    highlights: [
      "Architected a 5-agent pipeline (Planning, Retriever, Synthesizer, Critic/Verifier, Orchestrator) that autonomously detects Stripe API changes and generates fix PRs, integrating the Claude API for structured LLM reasoning (forced tool-use calls for classification, code synthesis, and verification), ChromaDB for semantic code retrieval, SQLite for relational state, Python AST analysis for call-site extraction behind a pluggable language-adapter interface, and Docker + GitHub CLI for sandboxed test verification and automated PR delivery.",
      "Diagnosed and resolved two failure classes that crashed the pipeline on rerun: non-idempotent re-indexing that silently duplicated call-site records (fixed by clearing state before each index pass) and a fragile LLM-reproduced-text patching strategy that broke on whitespace drift (redesigned to anchor every patch on byte-exact AST source spans via ast.get_source_segment, eliminating the failure mode instead of tolerating it).",
      "Validated end-to-end against a synthetic repo modeling a real historical Stripe deprecation (the 2020 Plans-to-Prices migration): reached 100% precision on affected-usage detection after calibrating a semantic-search distance threshold that removed a false-positive match, and verified fixes via real sandboxed pytest execution, correctly distinguishing 2 stale-test failures from actual regressions before opening a fully automated PR.",
    ],
  },
  {
    id: "scheduler-app",
    title: "Personal Adaptive Scheduler",
    tag: "Mobile / Full-Stack · Aug 2026",
    shortDesc:
      "An Expo app and FastAPI backend whose agent scrapes Canvas twice a day and uses Claude to fold new coursework into a fixed daily schedule.",
    description:
      "A single-user scheduling app built around a fixed daily skeleton of wake-up, run, workout, classes, a coffee-shop study block and bedtime. Twice a day an agent logs into Canvas with Playwright (the school doesn't grant API access), reads the calendar and dashboard, and asks Claude to turn that text into structured assignments with suggested work blocks, taking the user's own completion notes into account. A deterministic placer then fits each block around the day by priority. The Expo app shows the day as a timeline, has a calendar view, lets the user mark tasks done or skipped with notes, and gets push notifications when the schedule changes.",
    img: "/assets/scheduler-app.svg",
    tech: ["Python", "FastAPI", "SQLite", "Playwright", "Claude API", "React Native", "Expo", "TypeScript", "pytest"],
    github: "https://github.com/RahulBruh/scheduler-app",
    highlights: [
      "Built a FastAPI + SQLite backend that generates a fixed daily schedule and runs a Claude-powered agent twice a day, on 3:30 AM and 9:30 PM systemd timers, to fold new coursework into it.",
      "Resolved overlaps deterministically with a priority order (class > sleep > run > workout > coffee > assignment): agent suggestions are trimmed around higher-priority blocks or kept and flagged when they can't fit, and the generator is covered by pytest tests.",
      "Automated Canvas LMS access with Playwright browser automation and a saved login session, since API access wasn't available, and had Claude return strict JSON (assignments plus reschedule notes) parsed from the scraped page text.",
      "Built an Expo (React Native + TypeScript) app with a day timeline, calendar view, completion notes and push notifications, deployed against a VPS behind Caddy with systemd services.",
    ],
  },
  {
    id: "sdxl-lora",
    title: "SDXL LoRA Fine-Tune",
    tag: "AI / ML · Jul 2026",
    shortDesc:
      "Cyberpunk-style LoRA adapter for Stable Diffusion XL, trained end-to-end on a 24GB GPU via RunPod.",
    description:
      "Fine-tuned Stable Diffusion XL via LoRA (Diffusers, PEFT) to specialize image generation toward a custom visual style, training a low-rank adapter on the UNet rather than the full 2.6B+ parameter model.",
    img: "/assets/sdxl-lora.png",
    img2: "/assets/sdxl-lora-2.png",
    tech: [
      "PyTorch",
      "Diffusers",
      "PEFT",
      "Accelerate",
      "bitsandbytes",
      "Hugging Face Datasets",
      "Gradio",
    ],
    github: "https://github.com/RahulBruh/sdxl-cyberpunk-lora",
    highlights: [
      "Fine-tuned Stable Diffusion XL via LoRA (Diffusers, PEFT) to specialize image generation toward a custom visual style, training a low-rank adapter on the UNet rather than the full 2.6B+ parameter model",
      "Engineered a memory-constrained training pipeline in PyTorch and Accelerate (bf16 mixed precision, gradient checkpointing, 8-bit Adam via bitsandbytes, gradient accumulation) trained on a 24GB GPU rented from RunPod",
      "Built the end-to-end pipeline from scratch: dataset curation/preprocessing with Hugging Face Datasets, checkpoint-based overfitting analysis across training runs, and a CLI plus Gradio web app for inference",
    ],
  },
  {
    id: "remote-dev",
    title: "Remote Dev & Automation System",
    tag: "Systems / C++ · Jul 2026",
    shortDesc:
      "A Raspberry Pi gateway that wakes, reaches and drives a home machine from anywhere — plus health and coursework automation.",
    description:
      "A C++ remote development system using Boost.Asio and PTY/ConPTY to expose a live terminal session on a home machine, controllable from anywhere via a Raspberry Pi acting as an always-on gateway.",
    img: "/assets/remote-dev.png",
    tech: [
      "C++",
      "Boost.Asio",
      "PTY/ConPTY",
      "Raspberry Pi",
      "Wake-on-LAN",
      "SSH",
      "HealthKit API",
      "Canvas LMS API",
      "Claude API",
    ],
    github: "https://github.com/RahulBruh/wol-trigger",
    highlights: [
      "Built a C++ remote development system using Boost.Asio and PTY/ConPTY to expose a live terminal session on a home machine, controllable from anywhere via a Raspberry Pi acting as an always-on gateway.",
      "Configured Wake-on-LAN and an iOS Shortcut to remotely power on the home PC from sleep, then connected via Termius over SSH to establish a terminal session directly from an iPhone, including launching Claude Code to work on projects remotely.",
      "Integrated the Apple Watch (HealthKit) API to continuously log heart rate and calories burned, and the Canvas LMS API to automatically verify assignment submission status and retrieve turned-in files.",
      "Integrated Claude API to programmatically compare submitted assignment files against instructor-provided directions, flagging missing or incomplete requirements before grading.",
    ],
  },
  {
    id: "civicsource",
    title: "Civic Source — Hackathon",
    tag: "Hack Memphis · Nov 2025",
    img: "/assets/civicsource.png",
    shortDesc:
      "AI procurement platform linking Memphis authorities with 20,000+ small businesses.",
    description:
      "An AI procurement platform built at Hack Memphis, designed to link Memphis authorities with 20,000+ small businesses and reduce the outsourcing of city contracts — addressing the $41 million that leaves the Memphis community annually.",
    tech: [
      "React.js",
      "Tailwind CSS",
      "PostgreSQL",
      "Claude API",
      "Flask",
      "Google Places API",
      "Yelp API",
    ],
    github: "https://github.com/nepfvak/civicsource.github.io",
    highlights: [
      "Architected a sophisticated AI procurement platform utilizing React.js, Tailwind CSS, PostgreSQL, and Claude API, designed to link Memphis authorities with 20,000+ small businesses and expanding local business contract win rate by 12%.",
      "Designed to reduce outsourcing of city contracts to support local small businesses, addressing the $41 million that leaves the Memphis community annually.",
      "Engineered the back-end interface with Flask and Google Places API, and Yelp API, ensuring an intuitive user experience, completed in 18 hours with a 4-person team under a strict 24-hour deadline.",
    ],
  },
  {
    id: "astar-route-search",
    title: "A* Route Search",
    tag: "Algorithms · Sep 2025",
    shortDesc:
      "Fastest-route search over real downtown Nashville OpenStreetMap roads, comparing BFS, DFS, Dijkstra and A*, with an interactive visualizer you can run in the browser.",
    description:
      "A route planner built on raw OpenStreetMap data for downtown Nashville. The .osm XML is parsed into a directed road graph (one-way streets included) where every road class carries a speed, so edges cost travel time rather than distance. BFS, DFS, Dijkstra and A* all run on the same graph and the chosen route is exported as GPX to overlay in JOSM. The live demo above runs the same four algorithms on a grid so you can watch how each one explores.",
    img: "/assets/astar-route-search.svg",
    tech: ["Python", "A* / Dijkstra", "BFS / DFS", "OpenStreetMap", "Haversine", "pytest", "TypeScript", "React"],
    github: "https://github.com/RahulBruh/map_route_search_algorithm",
    highlights: [
      "Parsed OpenStreetMap XML for downtown Nashville into an adjacency-list road graph of about 62,000 nodes and 80,000 directed segments, keeping only drivable highway types and honoring oneway=yes/-1.",
      "Costed every edge as haversine distance divided by the road-class speed limit, and gave A* an admissible heuristic (straight-line distance at the top speed), so it returns the true fastest route.",
      "On the same trip, A* found the identical 2.9-minute route as Dijkstra while expanding 2,458 nodes instead of 7,857 (about 3× fewer); BFS returned a slower fewest-segments route and DFS a 27-mile detour.",
      "Wrote pytest tests that check one-way handling, unreachable targets, the haversine distance against a known city pair, and that A* matches Dijkstra's route cost on 50 random weighted graphs.",
      "Built this page's interactive visualizer in React and TypeScript: draw walls and weighted traffic cells, drag the endpoints, and compare cells explored and path cost across all four algorithms on one map.",
    ],
  },
];
