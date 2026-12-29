import { Mail, MapPin, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import AnimatedSection from "@/components/AnimatedSection";
import BlurText from "@/components/BlurText";
import { contactSocialLinks } from "@/data/socialLinks";

const contactInfo = [
  {
    icon: Mail,
    title: "Email",
    value: "rishabhkrkannaujiya@gmail.com",
  },
  {
    icon: MapPin,
    title: "Location",
    value: "Bengaluru, India",
  },
];

export default function Contact() {
  const { toast } = useToast();

  // Copy to clipboard helper (for contact info)
  const copyToClipboard = async (value: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast({ title: "Copied", description: `${value} copied to clipboard.` });
    } catch (e) {
      toast({ title: "Copy failed", description: "Could not copy to clipboard.", variant: "destructive" });
    }
  };





  return (
    <div className="section-shell bg-surface">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <BlurText as="h2" className="section-title text-foreground" text="Get In Touch" />
          <motion.div
            className="section-rule"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7 }}
          />
          <motion.p
            className="text-base sm:text-lg text-body max-w-3xl mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Have a question or any opportunities? I'd love to hear from you.
          </motion.p>
        </div>

        <div className="max-w-3xl mx-auto">
          <AnimatedSection delay={0.2}>
            <div className="space-y-8">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="p-6 rounded-2xl bg-card border border-border"
              >
                <h3 className="text-2xl font-semibold text-foreground mb-4">Contacts</h3>

                <div className="space-y-4 mb-6">
                  {contactInfo.map((info, idx) => {
                    const Icon = info.icon;
                    return (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <div className="flex min-w-0 items-center">
                          <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-muted shrink-0 mr-3">
                            <Icon className="text-icon" size={20} />
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">{info.title}</div>
                            <div className="text-muted-foreground break-all">{info.value}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 max-sm:ml-auto">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(info.value, info.title)}
                            aria-label={`Copy ${info.title}`}
                            title={`Copy ${info.title}`}
                          >
                            <Copy size={14} />
                          </Button>

                          {info.title === "Email" && (
                            <a href={`mailto:${info.value}`} className="text-sm inline-link">
                              Email
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-foreground mb-3">My Digital Footprint</h4>
                  <div className="flex flex-wrap gap-3">
                    {contactSocialLinks.map((s, i) => {
                      const Icon = s.icon;
                      return (
                        <motion.a
                          key={i}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`bg-secondary hover:bg-accent border border-border text-foreground w-11 h-11 rounded-lg flex items-center justify-center shadow-sm`}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          title={s.label}
                        >
                          <Icon size={18} />
                        </motion.a>
                      );
                    })}
                  </div>
                </div>
              </motion.div>

              {/* mini bio / quick CTA */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="p-6 rounded-2xl bg-card border border-border"
              >
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="flex-1">
                    <div className="font-semibold text-foreground">Want a quicker reply?</div>
                    <div className="text-sm text-muted-foreground">For a quicker reply and better connection, just drop me an email. I'll get back to you as soon as possible!</div>
                  </div>
                  <div>
                    <Button onClick={() => window.open('mailto:rishabhkrkannaujiya@gmail.com')}>
                      Quick Email
                    </Button>
                  </div>
                </div>
              </motion.div>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </div>
  );
}
