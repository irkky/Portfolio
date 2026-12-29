import { useLayoutEffect, useRef, useState } from "react";
import BlurText from "@/components/BlurText";
import { Heart, Mic, Camera, Book, Trophy, Award, Star, Medal, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import AnimatedSection, { AnimatedStagger, StaggerItem } from "../components/AnimatedSection";
import { motion } from "framer-motion";

const activities = [
  {
    title: "Secretary — Jagriti Club (Social & Welfare)",
    description:
      "Led a partnership with Koshish Foundation to run daily tutoring sessions and distribute study materials to underprivileged children; managed volunteer recruitment, scheduling and impact tracking.",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS5u0eba9RcH6FfjAzdRA3aq1zrgbQPQpSU7w&s&auto=format&fit=crop&w=1200&h=600",
    icon: Heart,
    meta: "300+ students reached",
    link: "https://www.instagram.com/jagriticlub/"
  },
  {
    title: "Editor-in-Chief — “Darpan” (Jagriti Club)",
    description:
      "Planned, edited and published the club magazine; coordinated writers, designers and production schedules to deliver each issue on time.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fjobsforeditors.com%2Fblog%2Fwp-content%2Fuploads%2F2017%2F11%2FEditor-in-Chief.png&f=1&nofb=1&ipt=60cec757af642ed875100f00200d4dde4e654223ad30b13fb35ac8289f2fbaf2&auto=format&fit=crop&w=1200&h=600",
    icon: Book,
    meta: "Editor-in-Chief",
    link: "https://libcatrecb.ltsinformatics.com/cgi-bin/koha/opac-page.pl?page_id=24"
  },
  {
    title: "Treasurer — Photography & Fine Arts Club",
    description:
      "Managed club finances, prepared budgets for events and equipment purchases, and ensured transparent expense tracking for faculty review.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fthumbs.dreamstime.com%2Fz%2Ftreasurer-text-blue-vintage-grungy-round-rubber-stamp-216936055.jpg&f=1&nofb=1&ipt=092bf2c7f0e032751d7ff74ca0a6cd999599cf5d612a35843d8fb4713b2e69cb&auto=format&fit=crop&w=1200&h=600",
    icon: Camera,
    meta: "Managed club budget",
    link: "https://drive.google.com/file/d/1p_VNU4WdH7_wLpZj70jIhANzrj1pfj8P/view?usp=sharing"
  },
  {
    title: "Coordinator — Literary Club",
    description:
      "Organized workshops, debates and literary events; handled publicity and member engagement to boost participation and enrich campus literary culture.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.rasischool.org%2Fwp-content%2Fuploads%2F2018%2F11%2Fliterary-club-2.jpg&f=1&nofb=1&ipt=98651763ce06b05a8b6e9b9774ad71e9510b7ae9c02dfb13d28e0450b1ceeb12&auto=format&fit=crop&w=1200&h=600",
    icon: Book,
    meta: "Workshops & debates",
    link: "https://drive.google.com/file/d/1gQWEoCYJjaz7We0qud421sNimQsZhr3o/view?usp=sharing"
  },
  {
    title: "Event Organizer & Anchor",
    description:
      "Planned and executed major campus events (college fest, Ambedkar Jayanti, Constitution Day); served as anchor/MC and coordinated logistics, volunteers and schedules.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fagievent.com%2Fpublic%2Fuploads%2F0000%2F1%2F2022%2F06%2F26%2Fevent-organizer-in-jakarta.jpg&f=1&nofb=1&ipt=c980290ca7a64f52d64a384a2c0bb59b9008ed397fa42d504dcdae26368751ba&auto=format&fit=crop&w=1200&h=600",
    icon: Mic,
    meta: "Multiple campus events",
    link: "https://www.youtube.com/@jagriticlub/videos"
  },
  {
    title: "Team Leader (Skit [Drama], Street Play)",
    description:
      "Directed and led a 20-member theatre team to produce street plays and Dramas addressing social issues for several times: managed rehearsals, scripts, props and performances.",
    image:
      "https://i.ytimg.com/vi/xcJ9WKVfYmw/hq720.jpg?sqp=-oaymwEhCK4FEIIDSFryq4qpAxMIARUAAAAAGAElAADIQj0AgKJD&rs=AOn4CLAu24ew1J2MCfy8PVjpvjUvx_zHaA&auto=format&fit=crop&w=1200&h=600",
    icon: Star,
    meta: "Led 20 performers",
    link: "https://www.youtube.com/watch?v=UV7qPCeuiLE"
  },
  {
    title: "Hackathon — SIH 2024 (Internal)",
    description:
      "Collaborated on a multidisciplinary team to analyze a problem, prototype a solution and present results — awarded 1st place in the college’s internal Smart India Hackathon (SIH) 2024.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fdigitallearning.eletsonline.com%2Fwp-content%2Fuploads%2F2024%2F12%2FSmart-India-Hackathon-2024-1.jpg&f=1&nofb=1&ipt=b8aa212dc445b8564674e7e2d1a29025067134b9e0c44cfc19a1e6b6b66bae9a&auto=format&fit=crop&w=1200&h=600",
    icon: Trophy,
    meta: "1st — SIH 2024 (internal)",
    link: "https://docs.google.com/presentation/d/1RDSj0EYyDZUFZ_p59S5dhJRVfOPCmqg3/edit?usp=sharing&ouid=109715324094134333979&rtpof=true&sd=true"
  },
  {
    title: "Hobbies: Chess & Photography",
    description:
      "Play competitive chess to sharpen strategic thinking and pursue photography as a creative outlet; regularly capture campus and street photography.",
    image:
      "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fi.pinimg.com%2Foriginals%2F80%2F9c%2F5d%2F809c5d28212444fb0692f2018deda3d5.jpg&f=1&nofb=1&ipt=a7e84089225a16c173ded6985513edac2730de8e91ecf281a5c82fc96111db6f&auto=format&fit=crop&w=1200&h=600",
    icon: Camera,
    meta: "Chess & photography",
    link: "https://www.instagram.com/rikkyfeed/"
  }
];

const achievements = [
  {
    icon: Trophy,
    title: "Hackathon Winner",
    description: "1st place — Internal Smart India Hackathon (SIH) 2024",
  },
  {
    icon: Medal,
    title: "Community Impact",
    description: "Helped 300+ underprivileged students through Jagriti × Koshish Foundation initiative",
  },
  {
    icon: Award,
    title: "Editor-in-Chief",
    description: "Published the Jagriti Club magazine “Darpan” as Editor-in-Chief",
  },
  {
    icon: Star,
    title: "Campus Events Lead",
    description: "Organized and anchored the college fest and civic programs (Ambedkar Jayanti, Constitution Day)",
  }
];

const INITIAL_ACTIVITY_COUNT = 6;

export default function Extracurricular() {
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstExtraLinkRef = useRef<HTMLAnchorElement>(null);
  const toggleIntent = useRef<"focus-link" | "collapse" | null>(null);
  const visibleActivities = expanded ? activities : activities.slice(0, INITIAL_ACTIVITY_COUNT);
  const hasMoreActivities = activities.length > INITIAL_ACTIVITY_COUNT;

  useLayoutEffect(() => {
    if (toggleIntent.current === "focus-link") firstExtraLinkRef.current?.focus();
    if (toggleIntent.current === "collapse") toggleRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    toggleIntent.current = null;
  }, [expanded]);

  return (
    <div className="section-shell bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <BlurText as="h2" className="section-title text-foreground" text="Beyond Code" />
          <AnimatedSection variant="fadeUp">
            <div className="section-rule"></div>
            <p className="text-base sm:text-lg text-body max-w-3xl mx-auto leading-relaxed">
              Well sometimes I switch from Syntax to Society, As you know: Code builds the product, but community builds the character.
            </p>
          </AnimatedSection>
        </div>
        
        <AnimatedStagger id="activity-grid" className={`grid md:grid-cols-2 lg:grid-cols-3 gap-8 ${hasMoreActivities ? "" : "mb-16"}`} staggerDelay={0.1}>
          {visibleActivities.map((activity, index) => {
            const Icon = activity.icon;
            return (
              <StaggerItem 
                key={activity.title}
                variant="scale"
                revealDelay={index >= INITIAL_ACTIVITY_COUNT ? (index - INITIAL_ACTIVITY_COUNT) * 0.08 : undefined}
                className="bg-card rounded-xl shadow-lg hover:shadow-2xl transition-[box-shadow,transform] duration-300 transform motion-safe:hover:-translate-y-2 overflow-hidden group border border-border motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:transition-none"
              >
                <div className="relative overflow-hidden">
                  <motion.img 
                    src={activity.image} 
                    alt={activity.title} 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.3 }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/iconpattern.png";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-semibold text-foreground">{activity.title}</h3>
                    <Icon className="text-icon shrink-0" size={20} />
                  </div>
                  <p className="text-body mb-4 leading-relaxed">{activity.description}</p>
                  <div className="flex flex-wrap gap-2 items-center justify-between mt-4">
                    <span className="bg-muted px-2 py-1 rounded-full text-xs font-medium text-muted-foreground">{activity.meta}</span>
                    <a 
                      ref={index === INITIAL_ACTIVITY_COUNT ? firstExtraLinkRef : undefined}
                      href={activity.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm font-medium inline-link"
                    >
                      View
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </AnimatedStagger>

        {hasMoreActivities && (
          <div className="mt-8 mb-16 flex justify-center">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={expanded}
              aria-controls="activity-grid"
              onClick={(event) => {
                toggleIntent.current = expanded ? "collapse" : event.detail === 0 ? "focus-link" : null;
                setExpanded(!expanded);
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {expanded ? "Show Less" : "Show More Activities"}
              {expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
            </button>
          </div>
        )}
        
        {/* Achievements Section */}
        <BlurText as="h3" className="text-2xl font-semibold text-foreground mb-8 text-center" text="Recent Achievements" />
        <AnimatedSection variant="fadeUp" delay={0.2}>
          <AnimatedStagger className="grid md:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.1}>
            {achievements.map((achievement, index) => {
              const Icon = achievement.icon;
              return (
                <StaggerItem 
                  key={index}
                  variant="scale"
                  className="bg-card p-6 rounded-xl shadow-lg text-center hover:shadow-xl transition-all duration-300 border border-border motion-safe:hover:-translate-y-1 group"
                >
                  <motion.div 
                    className={`w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.6 }}
                  >
                    <Icon className="text-icon" size={24} />
                  </motion.div>
                  <h4 className="font-semibold text-foreground mb-2">{achievement.title}</h4>
                  <p className="text-sm text-muted-foreground">{achievement.description}</p>
                </StaggerItem>
              );
            })}
          </AnimatedStagger>
        </AnimatedSection>
      </div>
    </div>
  );
}
