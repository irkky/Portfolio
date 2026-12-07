export interface Project {
  id: number;
  title: string;
  description: string;
  image: string;
  imageLabel?: string;
  technologies: string[];
  category: string;
  slug?: string;
  demoLabel?: string;
  demoUrl?: string;
  githubUrl?: string;
}

export const projects: Project[] = [
  {
    id: 11,
    slug: "india-through-time",
    demoLabel: "Explore timeline",
    title: "History of India",
    description:
      "An interactive history of India from prehistory through 2025, with a scroll-driven timeline, searchable events, and exhibits grounded in visual evidence and sources.",
    image: "/project-media/india-through-time.webp",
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
    image: "",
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
    image: "",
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
    image: "",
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
    image: "",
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
    image: "",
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
    image: "/project-media/blog-agent-video.jpg",
    imageLabel: "Recorded demo preview",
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
