import { useId } from "react";
import { BookOpen, BrainCircuit, Camera, Car, Cat, Cpu, FileText, Globe, Image, Landmark, Layers, Library, MapPin, MessageSquare, Newspaper, PenTool, Phone, Radio, ScanLine, Scissors, Search, Send, Shirt, type LucideIcon } from "lucide-react";
import type { Project, ProjectMedia } from "@/data/projects";

type Workflow = [string, LucideIcon, LucideIcon, LucideIcon];
const workflows: Record<number, Workflow> = {
  1: ["Upload · Extract · Review", FileText, ScanLine, Search],
  2: ["Image · Detection · Alert", Image, ScanLine, MapPin],
  3: ["Cameras · Frames · Vision", Camera, Layers, ScanLine],
  4: ["Image · Mask · Cutout", Image, Scissors, Layers],
  5: ["Article · Language · Insights", Globe, BookOpen, Search],
  6: ["Question · Model · Response", MessageSquare, BrainCircuit, Send],
  7: ["Prompt · Model · Image", MessageSquare, Cpu, Cat],
  8: ["Question · Retrieval · Answer", Search, Library, MessageSquare],
  9: ["Research · Draft · Review", Search, PenTool, FileText],
  10: ["Call · AI · Conversation", Phone, BrainCircuit, MessageSquare],
  11: ["Timeline · Exhibit · Sources", Landmark, Image, BookOpen],
  12: ["Drive · Park · Score", Car, MapPin, ScanLine],
  13: ["Draft · Preview · Publish", PenTool, Newspaper, Globe],
  14: ["Camera · Pose · Overlay", Camera, ScanLine, Shirt],
  15: ["Joystick · Handoff · Dashboard", Cpu, Radio, Layers],
  16: ["Ask · Compare · Track", MessageSquare, Search, MapPin],
};

const summaries: Record<number, string> = {
  1: "LegalMate extracts key details from a document for review alongside its summary.",
  2: "The prototype checks an image for signs of a crash and connects the result to an alert workflow.",
  3: "Multiple camera feeds supply frames for computer vision processing.",
  4: "A foreground mask separates the subject from its surroundings.",
  5: "WebLexis extracts article text and computes sentiment and readability scores.",
  6: "LangChain formats the question as a prompt and parses the model’s reply.",
  7: "A text prompt guides the model to generate a cat image.",
  8: "The assistant retrieves relevant document passages to give the model context for a question.",
  9: "The agents research a topic, write a draft and review the article before export.",
  10: "The Rails application connects outbound Twilio calls to an AI conversation.",
  11: "Each event leads from the timeline to an exhibit and its supporting sources.",
  12: "The simulator checks the car’s position in the bay and scores the parking attempt.",
  13: "Writers can review a Markdown draft before publishing it to the library.",
  14: "Pose landmarks guide the shirt overlay while the camera image stays on the device.",
  15: "Eight ESP32 boards pass a virtual ball using ESP-NOW. A browser dashboard follows the handoffs.",
  16: "Genie finds dishes within budget, asks for approval and tracks the simulated delivery.",
};

export function projectMedia(project: Project): ProjectMedia[] {
  const items: ProjectMedia[] = project.media ?? (project.image
    ? [{ type: "image", src: project.image, caption: project.imageLabel || project.title }]
    : []);
  if (items.some(item => item.type === "illustration")) return items;
  return [...items, { type: "illustration", caption: summaries[project.id] ?? project.description }];
}

const ink = "var(--text-body)";
const red = "var(--accent-indicator)";
function diagram(id: number, icons: LucideIcon[]) {
  switch (id) {
    case 2:
      return <>
        <path d="M64 230 231 79h114l166 151M289 79v151" strokeDasharray="17 14" opacity=".45"/>
        <path d="M195 138v-35h35m114 0h35v35m0 40v35h-35m-114 0h-35v-35" stroke={red} strokeWidth="3"/>
        <Car x="231" y="102" size={112} strokeWidth={1}/>
        <path d="M382 161h40l47-53h46" stroke={red} strokeDasharray="5 5"/>
        <MapPin x="462" y="68" size={36} color={red} />
      </>;
    case 3:
      return <>
        {[0,1,2,3].map(i => <g key={i} transform={`translate(${94+i%2*200} ${67+Math.floor(i/2)*94})`}>
          <rect width="188" height="82" rx="7" fill="var(--card)" stroke={i===1?red:ink} />
          <path d="M1 72 56 42l39 15 52-37 40 30M1 49l67-20 85 47" opacity=".42"/>
          <circle cx="16" cy="15" r="4" fill={red} stroke="none"/>
          <rect x={45+i*21} y="24" width="35" height="41" stroke={red}/>
        </g>)}
        <path className="diagram-signal" d="M80 152h416" stroke={red} strokeWidth="3"/>
      </>;
    case 5:
      return <>
        <FileText x="77" y="88" size={136} strokeWidth={1}/>
        <path d="M208 156h139m-92 0 32-36h50m-82 36 32 36h50" strokeDasharray="6 7" stroke={red}/>
        {[40,80,64,127,101,148].map((v,i)=><rect key={i} x={357+i*25} y={230-v} width="13" height={v} rx="4" fill={i===5?red:ink} stroke="none"/>)}
      </>;
    case 6:
      return <>
        <MessageSquare x="79" y="65" size={130} strokeWidth={1}/>
        <MessageSquare x="360" y="112" size={130} strokeWidth={1} color={red}/>
        <BrainCircuit x="249" y="114" size={78} strokeWidth={1}/>
        <path d="M114 118h62m-62 16h42M208 127h32m94 42h32"/>
        {[404,426,448].map(x=><circle key={x} cx={x} cy="169" r="5" fill={red} stroke="none"/>)}
      </>;
    case 7:
      return <>
        {[-32,-16,0].map(offset=><rect key={offset} x={221+offset} y={78-offset*.43} width="155" height="155" rx="12" fill="var(--surface)" opacity={offset ? .42 : 1}/>)}
        <Cat x="248" y="106" size={102} strokeWidth={1.1}/>
        {Array.from({length:24},(_,i)=><circle key={i} cx={89+i%5*17} cy={101+Math.floor(i/5)*26} r={2+i%4} fill={red} stroke="none" opacity={.28+i/36}/>)}
        <path d="M394 155h90m-45-45v90m-24-69 48 48m0-48-48 48" stroke={red}/>
      </>;
    case 8:
      return <>
        {[0,1,2].map(i=><g key={i} transform={`translate(82 ${60+63*i})`}>
          <rect width="145" height="53" rx="6" stroke={i===1?red:ink}/>
          <path d="M16 18h110M16 29h86M16 39h58" opacity=".6"/>
        </g>)}
        <path d="M227 87q38 0 72 60M227 214q38 0 72-60" opacity=".35"/>
        <path d="M227 150h178" stroke={red} strokeDasharray="5 6"/>
        <circle cx="324" cy="150" r="41" fill="var(--card)"/>
        <Search x="301" y="127" size={46}/>
        <MessageSquare x="400" y="102" size={100} strokeWidth={1}/>
        <path stroke={red} d="M450 126v36m-18-18h36" strokeWidth="6"/>
      </>;
    case 10:
      return <>
        <Phone x="60" y="120" size={65} strokeWidth={1.3}/>
        {Array.from({length:39},(_,i)=>{
          const h=4+Math.abs(Math.sin(i*.57)*Math.cos(i*.15))*76;
          return <path key={i} d={`M${149+7.4*i} ${156-h}v${2*h}`} stroke={i%9<4?red:ink} strokeWidth="4"/>;
        })}
        <Radio x="457" y="116" size={76} strokeWidth={1.3}/>
      </>;
    case 15:
      return <>
        <ellipse cx="288" cy="157" rx="196" ry="80" strokeDasharray="6 8" opacity=".7"/>
        {Array.from({length:8},(_,i)=>{
          const a=i*Math.PI/4;
          return <g key={i} transform={`translate(${288+196*Math.cos(a)} ${157+80*Math.sin(a)})`}>
            <rect x="-22" y="-17" width="44" height="34" rx="5" fill="var(--surface)" stroke={i===7?red:ink}/>
            <Cpu x="-13" y="-13" size={26} strokeWidth={1.3}/>
          </g>;
        })}
        <Radio x="248" y="117" size={80} strokeWidth={1.2} color={red}/>
        <path className="diagram-signal" d="M297 150 399 112" stroke={red} strokeDasharray="6 6"/>
      </>;
    default:
      return <>
        <path className="diagram-signal" d="M105 159h366" stroke={red} strokeDasharray="6 7"/>
        {icons.map((Icon,i)=><g key={i} transform={`translate(${107+i*181} 159)`}>
          <circle r="59" fill="var(--card)" stroke={i===1?red:ink} />
          <Icon x="-29" y="-29" size={58} strokeWidth={1.1} />
        </g>)}
      </>;
  }
}

export default function ProjectIllustration({project}: {project: Project}) {
  const grid = useId();
  const [steps, ...icons] = workflows[project.id] ?? [project.title, FileText, Cpu, Layers];
  return <svg viewBox="0 0 576 360" className="project-diagram" role="img" aria-label={`${project.title} workflow illustration. ${steps}`}>
    <defs>
      <pattern id={grid} width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="9" cy="9" r="1.1" fill={ink} opacity=".21"/>
      </pattern>
    </defs>
    <rect width="576" height="360" fill={`url(#${grid})`}/>
    <g fill="none" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {diagram(project.id, icons)}
    </g>
    <text x="288" y="293" textAnchor="middle" fontSize="19" letterSpacing="1" fill="var(--foreground)">{steps}</text>
  </svg>;
}
