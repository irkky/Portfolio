import { Brain, Scan, Database, Network, Layers3, MessageSquareCode } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import {
  SiC, SiCanva, SiFlask, SiGit, SiGithub, SiGooglecloud, SiHuggingface, SiJavascript,
  SiJupyter, SiLangchain, SiMongodb, SiMysql, SiNextdotjs, SiOpenai, SiPostgresql,
  SiPostman, SiPython, SiReact, SiStreamlit, SiTensorflow, SiThreedotjs, SiTypescript,
} from "react-icons/si";

export const technologyCategories = ["AI & Data", "Languages", "Web & APIs", "Databases & Cloud", "Developer Tools"] as const;
export type TechnologyCategory = typeof technologyCategories[number];

export interface Technology {
  name: string;
  category: TechnologyCategory;
  icon: ComponentType<Pick<SVGProps<SVGSVGElement>, "className" | "aria-hidden">>;
  brand?: string | true;
  level?: number;
  description: string;
  experience: string;
  projectTags?: string[];
  projectIds?: number[];
}

export const technologies: Technology[] = [
  {
    name: "Python", category: "Languages", icon: SiPython, brand: "#478bc1", level: 5,
    description: "A general-purpose language for backend services, automation, and machine learning.",
    experience: "Used Python for backend development and automation during my internship, and for portfolio projects in computer vision, document retrieval, and AI agents.",
  },
  {
    name: "React", category: "Web & APIs", icon: SiReact, brand: "#45b5d0",
    description: "A library for building component-based user interfaces.",
    experience: "Used React in the History of India timeline, the Article Forge editorial workspace, and the LegalMate document workflow.",
  },
  {
    name: "TypeScript", category: "Languages", icon: SiTypescript, brand: "#427acc", level: 2,
    description: "JavaScript with static types for application data and interfaces.",
    experience: "Project stacks include TypeScript for the History of India timeline, PARKLAB’s 3D simulator, and Article Forge’s publishing workflow.",
  },
  {
    name: "Generative AI", category: "AI & Data", icon: Brain, level: 4,
    description: "Models that generate text, images, and other content from instructions and context.",
    experience: "Built workflows for article drafting, document summaries, and custom image generation, with interfaces for reviewing model output.",
    projectTags: ["Gemini", "Gemini 2.5", "Mistral 8x7B", "OpenAI", "Llama 3.1"], projectIds: [7, 16],
  },
  {
    name: "Machine Learning", category: "AI & Data", icon: Network, level: 4,
    description: "Models that learn patterns from examples to make predictions or extract useful signals.",
    experience: "Applied existing models to camera streams, background removal, and webcam pose estimation.",
    projectTags: ["TensorFlow", "PyTorch", "MediaPipe"],
  },
  {
    name: "Deep Learning", category: "AI & Data", icon: Layers3, level: 4,
    description: "Multi-layer neural networks used for tasks such as image and video analysis.",
    experience: "Used deep-learning frameworks in the multi-camera computer vision project and the image background remover.",
    projectTags: ["TensorFlow", "PyTorch"],
  },
  {
    name: "Computer Vision", category: "AI & Data", icon: Scan, level: 3,
    description: "Processing images and video to detect objects, segment scenes, or estimate motion and pose.",
    experience: "Explored vision through multi-camera CCTV processing, foreground separation, webcam garment overlays, and an accident detection prototype.",
    projectIds: [2, 3, 4, 14],
  },
  {
    name: "Prompt Engineering", category: "AI & Data", icon: MessageSquareCode, level: 5,
    description: "Designing model instructions, context, and output formats to make responses easier to review and use.",
    experience: "AI Blog Agent separates research, drafting, and review into distinct agent roles. Article Forge uses model generation as one stage of an editable writing workflow.",
    projectIds: [9, 13, 16],
  },
  {
    name: "TensorFlow", category: "AI & Data", icon: SiTensorflow, brand: "#ff8d26", level: 4,
    description: "A machine-learning framework for building and running numerical models.",
    experience: "TensorFlow is part of the Multi-Camera CCTV pipeline for processing and analyzing video feeds.",
  },
  {
    name: "LangChain", category: "AI & Data", icon: SiLangchain, brand: "#45ad9b", level: 4,
    description: "A framework for connecting language models to prompts, tools, and retrieved information.",
    experience: "Used LangChain for a conversational interface and a retrieval-augmented assistant that brings context into model responses.",
  },
  {
    name: "Hugging Face", category: "AI & Data", icon: SiHuggingface, brand: "#edb937",
    description: "A platform for finding, sharing, and using machine-learning models and datasets.",
    experience: "The portfolio includes a published custom cat model and applications that list Hugging Face in their background-removal or retrieval stack.",
  },
  {
    name: "OpenAI", category: "AI & Data", icon: SiOpenai, brand: true,
    description: "An AI platform with language models for tasks such as dialogue and text generation.",
    experience: "OpenAI is listed as a model provider in the LangChain Chatbot project.",
  },
  {
    name: "Streamlit", category: "Web & APIs", icon: SiStreamlit, brand: "#f66c75", level: 4,
    description: "A Python framework for turning data and model workflows into interactive web apps.",
    experience: "Used Streamlit to expose model inputs and outputs in the background remover, the Medical RAG Assistant, and other portfolio demos.",
  },
  {
    name: "Flask", category: "Web & APIs", icon: SiFlask, brand: true, level: 3,
    description: "A lightweight Python framework for HTTP routes and web services.",
    experience: "Part of my Python backend toolkit.",
  },
  {
    name: "REST API", category: "Web & APIs", icon: Network, level: 3,
    description: "HTTP interfaces organized around resources, methods, and predictable responses.",
    experience: "Article Forge documents separate public article and editorial endpoints, with validation and publish-state controls.",
    projectTags: ["Express"],
  },
  {
    name: "JavaScript", category: "Languages", icon: SiJavascript, brand: "#e9c856",
    description: "The browser’s programming language for interaction, rendering, and client-side state.",
    experience: "Used in THREAD’s webcam interface and the browser dashboard for Relay’s ESP32 devices.",
  },
  {
    name: "C", category: "Languages", icon: SiC, brand: "#648cce", level: 4,
    description: "A compiled language that exposes memory and data representation directly.",
    experience: "Part of my programming toolkit for working with lower-level data and memory.",
  },
  {
    name: "SQL", category: "Languages", icon: Database, level: 4,
    description: "A language for querying and working with relational data.",
    experience: "Article Forge documents optional PostgreSQL persistence, and the AI Calling System lists PostgreSQL as its database.",
    projectTags: ["PostgreSQL"],
  },
  {
    name: "Next.js", category: "Web & APIs", icon: SiNextdotjs, brand: true,
    description: "A React framework with routing and server-rendered page support.",
    experience: "Twiggy Genie serves its chat interface, API and MCP endpoint from one Next.js app. History of India uses Next.js for its server-rendered chapter readers.",
  },
  {
    name: "Three.js", category: "Web & APIs", icon: SiThreedotjs, brand: true,
    description: "A JavaScript library for 3D rendering in the browser.",
    experience: "PARKLAB uses Three.js to render its procedural parking lot, vehicle, and camera views.",
  },
  {
    name: "MongoDB", category: "Databases & Cloud", icon: SiMongodb, brand: "#4dc17a",
    description: "A document database for storing structured records and associated metadata.",
    experience: "LegalMate uses MongoDB for document history in its upload and analysis workflow.",
  },
  {
    name: "PostgreSQL", category: "Databases & Cloud", icon: SiPostgresql, brand: "#5997c1",
    description: "A relational database with SQL queries, constraints, and transaction support.",
    experience: "Documented as an optional persistence layer in Article Forge and listed in the AI Calling System’s Rails stack.",
  },
  {
    name: "MySQL", category: "Databases & Cloud", icon: SiMysql, brand: "#4288aa",
    description: "A relational database used to store and query structured data with SQL.",
    experience: "Part of my relational database and SQL toolkit.",
  },
  {
    name: "Google Cloud", category: "Databases & Cloud", icon: SiGooglecloud, brand: "#5b95ee",
    description: "A cloud platform for deploying services and using managed infrastructure.",
    experience: "Part of my cloud toolkit.",
  },
  {
    name: "Git", category: "Developer Tools", icon: SiGit, brand: "#ed745d",
    description: "Version control for tracking project changes and maintaining a source history.",
    experience: "My public project repositories provide versioned source and documentation. Explore a few examples below.",
    projectIds: [11, 12, 13],
  },
  {
    name: "GitHub", category: "Developer Tools", icon: SiGithub, brand: true,
    description: "Repository hosting for sharing source code, documentation, and project history.",
    experience: "Published source repositories accompany the portfolio’s case studies and selected prototypes.",
    projectIds: [11, 12, 13, 1, 15],
  },
  {
    name: "Jupyter", category: "Developer Tools", icon: SiJupyter, brand: "#ef891e",
    description: "A notebook environment that combines code, outputs, and written notes.",
    experience: "AI Blog Agent includes a public Kaggle capstone notebook that documents the project.",
    projectIds: [9],
  },
  {
    name: "Postman", category: "Developer Tools", icon: SiPostman, brand: "#ff814e",
    description: "A client for sending HTTP requests and inspecting API responses.",
    experience: "Part of my toolkit for exploring and testing HTTP APIs.",
  },
  {
    name: "Canva", category: "Developer Tools", icon: SiCanva, brand: "#34bfd0",
    description: "A visual design tool for producing graphics, presentations, and layouts.",
    experience: "Part of my visual design toolkit.",
  },
];
