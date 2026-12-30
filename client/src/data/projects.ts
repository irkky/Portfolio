export type ProjectMedia =
  | { type: "image"; src: string; caption: string; thumbnail?: string }
  | { type: "video"; src: string; poster: string; caption: string }
  | { type: "comparison"; before: string; after: string; caption: string }
  | { type: "illustration"; caption: string };

export interface Project {
  id: number;
  title: string;
  description: string;
  image: string;
  imageLabel?: string;
  media?: ProjectMedia[];
  technologies: string[];
  category: string;
  slug?: string;
  demoLabel?: string;
  demoUrl?: string;
  githubUrl?: string;
}

const mediaRoot = "/project-media/";
function still(file: string, caption: string): ProjectMedia {
  return { type: "image", src: mediaRoot + file, caption };
}

function clip(name: string, poster: string, caption: string): ProjectMedia {
  return { type: "video", src: mediaRoot + name + ".mp4", poster: mediaRoot + poster, caption };
}

export const projects: Project[] = [
  {
    id: 16,
    slug: "twiggy-genie",
    demoLabel: "Try Genie",
    title: "Twiggy Genie",
    description:
      "A food ordering assistant that remembers your preferences across English, Hindi and Hinglish. Compare dishes, review the bill and track a simulated delivery.",
    image: "/project-media/twiggy-genie.webp",
    media: [
      still("twiggy-genie.webp", "Genie’s vegetarian picks for a ₹500 budget in Bengaluru."),
      clip("twiggy-genie", "twiggy-genie.webp", "Searching for dosa in the Explore menu and browsing the results."),
      still("twiggy-chat.webp", "Genie answers a Hinglish request for masala dosa with a dish, price and delivery estimate."),
      still("twiggy-checkout.webp", "Mobile checkout shows the discount and ₹245 total before confirmation."),
      still("twiggy-tracking.webp", "The simulated delivery route and order milestones."),
    ],
    technologies: ["Next.js", "Groq", "MCP", "TypeScript", "React", "PostgreSQL"],
    category: "GenAI",
    demoUrl: "https://twiggy-genie-jade.vercel.app/",
    githubUrl: "https://github.com/irkky/twiggy-genie",
  },
  {
    id: 11,
    slug: "india-through-time",
    demoLabel: "Explore timeline",
    title: "History of India",
    description:
      "An interactive history of India from prehistory through 2025, with a scroll-driven timeline, searchable events, and exhibits grounded in visual evidence and sources.",
    image: "/project-media/india-through-time.webp",
    media: [
      still("india-through-time.webp", "The opening map of the History of India timeline."),
      clip("india", "india-through-time.webp", "Moving from the map into the historical timeline."),
      still("india-exhibit.webp", "The Attirampakkam exhibit with its location map, evidence and timeline controls."),
    ],
    technologies: ["Next.js", "React", "TypeScript", "GSAP"],
    category: "Web",
    demoUrl: "https://india-through-time-one.vercel.app/",
    githubUrl: "https://github.com/irkky/india-through-time",
  },
  {
    id: 12,
    slug: "parklab-3d",
    demoLabel: "Play on desktop",
    title: "PARKLAB 3D",
    description:
      "A desktop parking simulator with a procedural 3D environment, three scored missions, and support for either keyboard driving or an optional ESP32 joystick over Web Serial.",
    image: "/project-media/parklab-3d.webp",
    media: [
      still("parklab-3d.webp", "The PARKLAB parking simulator."),
      clip("park", "parklab-3d.webp", "Driving into the marked bay and completing the first parking mission."),
      still("park-bay.webp", "Approaching the parking bay in chase camera view."),
    ],
    technologies: ["Three.js", "TypeScript", "WebGL 2", "ESP32", "Web Serial"],
    category: "3D & IoT",
    demoUrl: "https://joystick-parking-simulator.vercel.app/",
    githubUrl: "https://github.com/irkky/joystick-parking-simulator",
  },
  {
    id: 13,
    slug: "article-forge",
    demoLabel: "Visit website",
    title: "Article Forge",
    description:
      "An editorial workspace with optional Gemini-assisted drafting, live Markdown preview, and publishing controls that keep drafts out of the public article library.",
    image: "/project-media/article-forge.webp",
    media: [
      still("article-forge.webp", "The Article Forge editorial workspace landing page."),
      clip("forge", "article-forge.webp", "Browsing the public site and its featured articles."),
      still("forge-studio.webp", "The creator studio lets writers start with article titles or a blank draft."),
    ],
    technologies: ["React", "TypeScript", "Express", "Gemini", "PostgreSQL"],
    category: "GenAI",
    demoUrl: "https://ai-article-forge.vercel.app/",
    githubUrl: "https://github.com/irkky/AI-Article-Forge",
  },
  {
    id: 14,
    title: "THREAD — Virtual Trial Room",
    description:
      "A browser-based webcam prototype that uses MediaPipe pose landmarks to align illustrated shirts with the wearer’s movement. Camera frames are processed on-device.",
    image: "/project-media/thread.webp",
    media: [
      still("thread.webp", "The fitting studio with the camera off and four shirts to choose from."),
      clip("thread", "thread.webp", "Selecting shirt colors and opening the size guide with the camera off."),
      still("thread-guide.webp", "The sizing guide for the virtual fitting room."),
    ],
    technologies: ["MediaPipe", "JavaScript", "Canvas", "Python", "FastAPI"],
    category: "Computer Vision",
    githubUrl: "https://github.com/irkky/Virtual-trial-room",
  },
  {
    id: 15,
    title: "Relay — ESP32 Virtual Ball Passing",
    description:
      "An eight-board ESP32 classroom game that passes a virtual ball over ESP-NOW, with acknowledged handoffs and an offline browser dashboard connected over USB serial.",
    image: "",
    technologies: ["ESP32", "ESP-NOW", "C++", "JavaScript", "Web Serial"],
    category: "3D & IoT",
    githubUrl: "https://github.com/irkky/Relay-ESP32-Virtual-Ball-Passing",
  },
  {
    id: 1,
    slug: "legalmate",
    demoLabel: "Live app",
    title: "LegalMate",
    description:
      "AI-powered tool to quickly analyze legal documents, extract key info, detect risks, and generate summaries saving time and effort.",
    image: "/project-media/legalmate-home.webp",
    media: [still("legalmate-home.webp", "The public document upload interface and analysis options.")],
    technologies: ["React", "Node.js", "MongoDB", "Mistral 8x7B"],
    category: "Web",
    demoUrl: "https://legal-document-analysis-system.vercel.app/",
    githubUrl: "https://github.com/irkky/LegalMate---AI-Powered-Legal-Document-Analysis-System",
  },
  {
    id: 2,
    slug: "accident-detection",
    demoLabel: "Watch demo",
    title: "Accident Detection",
    description:
      "An application that detects accidents in images and triggers emergency responses using AI. Built for rapid emergency response integration & smart city applications.",
    image: "",
    technologies: ["Python", "Gemini", "Streamlit", "Twilio"],
    category: "Computer Vision",
    demoUrl: "https://www.linkedin.com/posts/rishabh-kr-kannaujiya_ai-python-genai-activity-7321617472279769090-NIcF?utm_source=share&utm_medium=member_desktop&rcm=ACoAADSHLP4B3jdoLFGD8Jb2wdsg55ddJlGU3gE",
    githubUrl: "https://github.com/irkky/AI-powered-Accident-Detection-System",
  },
  {
    id: 3,
    demoLabel: "Watch demo",
    title: "Multi-Camera CCTV",
    description:
      "A comprehensive system for processing and analyzing multi-camera CCTV footage using advanced computer vision techniques.",
    image: "",
    technologies: ["TensorFlow", "OpenCV", "Python", "NumPy", "Computer Vision"],
    category: "Computer Vision",
    demoUrl: "https://www.linkedin.com/posts/rishabh-kr-kannaujiya_computervision-python-tensorflow-activity-7220721661187170304-iCvG?utm_source=share&utm_medium=member_desktop&rcm=ACoAADSHLP4B3jdoLFGD8Jb2wdsg55ddJlGU3gE",
    githubUrl: "https://github.com/irkky/Multi-Camera-CCTV-Video-Processing",
  },
  {
    id: 4,
    demoLabel: "Live app",
    title: "Background Remover",
    description:
      "An AI-powered tool that removes backgrounds from images, enhancing visual content for various applications. Ideal for e-commerce, social media, and content creation.",
    image: "/project-media/remover.webp",
    media: [
      { type: "comparison", before: mediaRoot + "remover-before.webp", after: mediaRoot + "remover-after.webp",
        caption: "Drag the divider to compare the original calf photograph with the night sky replacement." },
      clip("remover", "remover.webp", "From the segmentation mask to a custom background in the recorded demo."),
      still("remover.webp", "The original photo, foreground mask and final composite side by side."),
    ],
    technologies: ["PyTorch", "Python", "Streamlit", "Hugging Face", "NumPy", "Pandas", "OpenCV"],
    category: "Computer Vision",
    demoUrl: "https://ai-powered-background-remover-586czjzdqxbhwjzz3uugb9.streamlit.app/",
    githubUrl: "https://github.com/irkky/AI-Powered-Background-Remover",
  },
  {
    id: 5,
    title: "WebLexis",
    description:
      "A web application that scrapes articles from the web, analyzes their language, and provides insights into readability, sentiment, and more.",
    image: "/project-media/weblexis.webp",
    imageLabel: "Analysis report",
    media: [{
      type: "image", src: mediaRoot + "weblexis-report.webp", thumbnail: mediaRoot + "weblexis.webp",
      caption: "The WebLexis output spreadsheet with sentiment, readability and word-count metrics.",
    }],
    technologies: ["Python", "NLTK", "Pandas", "Selenium"],
    category: "Web Scraping",
    githubUrl: "https://github.com/irkky/WebLexis-Scraping-and-Analyzing-the-Language-of-Articles",
  },
  {
    id: 6,
    demoLabel: "Watch demo",
    title: "LangChain Chatbot",
    description:
      "A chatbot application built using LangChain, integrating various AI models to provide intelligent responses and interactions.",
    image: "/project-media/langchain.webp",
    media: [still("langchain.webp", "The Streamlit chatbot’s question field before a prompt is submitted.")],
    technologies: ["LangChain", "OpenAI", "Streamlit", "Python"],
    category: "GenAI",
    demoUrl: "https://www.linkedin.com/posts/rishabh-kr-kannaujiya_langchain-gpt-openai-activity-7107355860850421760-dJul?utm_source=share&utm_medium=member_desktop&rcm=ACoAADSHLP4B3jdoLFGD8Jb2wdsg55ddJlGU3gE",
    githubUrl: "https://github.com/irkky/LangChain-ChatBot",
  },
  {
    id: 7,
    demoLabel: "Model",
    title: "My Pet Cat",
    description:
      "A fun project that generates images of a pet cat using AI, showcasing the capabilities of generative models in creating realistic images.",
    image: "/project-media/cat.webp",
    imageLabel: "Model output",
    media: [
      still("cat.webp", "A generated tabby portrait from the model’s public sample gallery."),
      still("cat-snow.webp", "A second generated sample shows the tabby perched on a snowy branch."),
    ],
    technologies: ["Hugging Face", "Python"],
    category: "GenAI",
    demoUrl: "https://huggingface.co/irkky/my-pet-cat",
    githubUrl: "https://huggingface.co/irkky/my-pet-cat/tree/main",
  },
  {
    id: 8,
    title: "Medical RAG Assistant",
    description:
      "An intelligent RAG-based Medical Assistant built with Streamlit, LangChain, and Llama 3.1.",
    image: "",
    technologies: ["Hugging Face", "Streamlit", "LangChain", "Llama 3.1", "Pinecone", "Python"],
    category: "GenAI",
    githubUrl: "https://github.com/irkky/Medical-RAG-Streamlit-Application",
  },
  {
    id: 9,
    slug: "ai-blog-agent",
    demoLabel: "Notebook",
    title: "AI Blog Agent",
    description:
      "A multi-agent writing workflow that coordinates research, drafting, review, and SEO with Google ADK and Gemini 2.5.",
    image: "/project-media/blog-workspace.webp",
    media: [
      still("blog-workspace.webp", "The AI Blog Agent workspace with topic, audience, tone and word count controls."),
      still("blog-agent-video.jpg", "Cover of the AI Blog Agent walkthrough. Watch the full recording in the case study."),
    ],
    technologies: ["Streamlit", "Python", "Google ADK", "Gemini 2.5"],
    category: "GenAI",
    demoUrl: "https://www.kaggle.com/code/rishabhkannaujiya/ai-blog-agent-capstone-submission-concierge",
    githubUrl: "https://github.com/irkky/AI-Blog-Agent",
  },
  {
    id: 10,
    title: "AI Calling System",
    description:
      "Ruby on Rails application that transforms outbound calling through seamless AI-driven automation.",
    image: "",
    technologies: ["Ruby on Rails", "Gemini 2.5", "Twilio", "PostgreSQL"],
    category: "GenAI",
    githubUrl: "https://github.com/irkky/Autodialer-AI-Powered-Calling-System",
  },
];
