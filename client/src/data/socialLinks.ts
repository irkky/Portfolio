import { Github, Instagram, Linkedin, Twitter } from "lucide-react";
import { SiCredly, SiKaggle, SiLeetcode } from "react-icons/si";

const github = { icon: Github, href: "https://github.com/irkky", label: "GitHub", color: "bg-slate-800 hover:bg-slate-900" };
const linkedin = { icon: Linkedin, href: "https://www.linkedin.com/in/rishabh-kr-kannaujiya/", label: "LinkedIn", color: "bg-blue-600 hover:bg-blue-700" };
const twitter = { icon: Twitter, href: "https://x.com/i_rkky", label: "X (Twitter)", color: "bg-blue-400 hover:bg-blue-500" };
const kaggle = { icon: SiKaggle, href: "https://www.kaggle.com/rishabhkannaujiya", label: "Kaggle", color: "bg-sky-500 hover:bg-sky-600" };

export const socialLinks = [github, linkedin, twitter, kaggle];

export const contactSocialLinks = [
  linkedin,
  github,
  { icon: SiCredly, href: "https://www.credly.com/users/rishabh-kumar-kannaujiya", label: "Credly", color: "bg-red-600 hover:bg-red-700" },
  twitter,
  { icon: Instagram, href: "https://www.instagram.com/i_rkky/", label: "Instagram", color: "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700" },
  { icon: SiLeetcode, href: "https://leetcode.com/irkky/", label: "LeetCode", color: "bg-yellow-500 hover:bg-yellow-600" },
  kaggle,
];
