"use client";

import {
  BookOpen,
  Smile,
  Mic,
  Languages,
  Clapperboard,
  Gamepad2,
  Podcast,
  Brain,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { LucideIcon } from "lucide-react";

const PROMPT_SUGGESTIONS: {
  label: string;
  prompt: string;
  icon: LucideIcon;
}[] = [
    {
      label: "Narrate a story",
      prompt:
        "In a village tucked between mist-covered mountains, there lived an old clockmaker whose clocks never told the right time — but they always told the truth. One rainy evening, a stranger walked in and asked for a clock that could show him his future.",
      icon: BookOpen,
    },
    {
      label: "Tell a silly joke",
      prompt:
        "Why don't scientists trust atoms? Because they make up everything! And honestly, I once asked an atom if it was positive about that — it said it had lost an electron. I said, are you sure? It replied, I'm positive!",
      icon: Smile,
    },
    {
      label: "Record an advertisement",
      prompt:
        "Introducing BrightBean Coffee — the smoothest roast you'll ever taste. Sourced from high-altitude farms, slow-roasted to perfection, and delivered fresh to your door every single week. Wake up to something extraordinary. Try BrightBean today and get your first bag free.",
      icon: Mic,
    },
    {
      label: "Speak in different languages",
      prompt:
        "Hello and welcome! Today we're going on a journey around the world. Bonjour, comment allez-vous? Hola, bienvenidos a todos. Guten Tag, willkommen bei uns. Ciao a tutti, benvenuti. Let's celebrate the beauty of language together.",
      icon: Languages,
    },
    {
      label: "Direct a dramatic movie scene",
      prompt:
        "The rain hammered against the window as she turned to face him. You knew, didn't you? she whispered, her voice barely holding together. He stepped forward, jaw clenched. I did what I had to do. The silence between them was louder than the storm outside.",
      icon: Clapperboard,
    },
    {
      label: "Hear from a video game character",
      prompt:
        "Listen up, adventurer. The realm of Ashenvale is crumbling, and the Crystal of Eternity has been shattered into seven pieces. You are the only one who can reassemble it. Gather your courage, sharpen your blade, and meet me at the Gates of Dawn. Time is not on our side.",
      icon: Gamepad2,
    },
    {
      label: "Introduce your podcast",
      prompt:
        "Hey everyone, welcome back to another episode of The Curious Mind — the podcast where we dig into the stories, science, and strange ideas that shape our world. I'm your host, and today we have an incredible guest who's going to challenge everything you thought you knew.",
      icon: Podcast,
    },
    {
      label: "Guide a meditation class",
      prompt:
        "Close your eyes and take a deep breath in. Hold it gently... and release. Feel the weight of the day slowly melting away. With each breath, you're sinking deeper into calm. There is nowhere else you need to be. Just here. Just now. Breathe in peace, breathe out tension.",
      icon: Brain,
    },
    {
      label: "Hindi: कहानी सुनाएं",
      prompt:
        "एक समय की बात है, एक पुराने गांव में एक जादूगर रहता था। उसके पास एक ऐसी किताब थी जिसे जो भी पढ़ता, उसके सारे सपने सच हो जाते थे।",
      icon: BookOpen,
    },
    {
      label: "Hindi: प्रेरक विचार",
      prompt:
        "सफलता की यात्रा में सबसे महत्वपूर्ण कदम है—शुरुआत करना। आपकी मेहनत आज आपको वो कल देगी जिसका आपने सपना देखा है।",
      icon: Mic,
    },
    {
      label: "Hindi: समाचार बुलेटिन",
      prompt:
        "नमस्कार, आज की मुख्य खबरों में आपका स्वागत है। शहर में नए टेक पार्क का उद्घाटन हुआ है, जिससे हज़ारों लोगों को रोज़गार मिलने की उम्मीद है।",
      icon: Podcast,
    },
    {
      label: "Hinglish: Casual baat cheet",
      prompt:
        "यार, आज का दिन एकदम मस्त था! ऑफिस में सब ठीक था, लंच पे बिरयानी थी, और शाम को friends के साथ coffee पीने गई। Life में छोटी छोटी खुशियां ही तो होती हैं, है ना?",
      icon: Smile,
    },
    {
      label: "Hinglish: Motivational speech",
      prompt:
        "दोस्तों, life में बहुत सारी मुश्किलें आती हैं, लेकिन याद रखो — हर problem का solution होता है। हार मत मानो। एक बार और try करो, क्योंकि success वही पाता है जो रुकता नहीं। You got this!",
      icon: Mic,
    },
    {
      label: "Hinglish: Funny joke",
      prompt:
        "एक बार एक बंदा doctor के पास गया और बोला, डॉक्टर साहब मुझे नींद नहीं आती। Doctor ने कहा, क्या problem है? बंदा बोला, रात को मुझे लगता है कोई मुझे देख रहा है। Doctor ने बोला, कौन? बंदा बोला, मेरी बीवी!",
      icon: Smile,
    },
    {
      label: "Hinglish: Product pitch",
      prompt:
        "क्या आप भी अपनी skin care से frustrated हैं? अब tension मत लो! Introducing GlowUp Serum — एक bottle में पूरा solution। सिर्फ 7 दिन में results देखोगे, guarantee के साथ। Order करो आज ही और पाओ flat 30% off!",
      icon: Mic,
    },
  ];

export function PromptSuggestions({
  onSelect,
}: {
  onSelect: (prompt: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-sm text-muted-foreground">Get started with</p>
      <div className="flex flex-wrap gap-2">
        {PROMPT_SUGGESTIONS.map((suggestion) => (
          <Badge
            key={suggestion.label}
            variant="outline"
            className="cursor-pointer gap-1.5 py-1 px-2.5 text-xs hover:bg-accent rounded-md"
            onClick={() => onSelect(suggestion.prompt)}
          >
            <suggestion.icon className="size-3.5 shrink-0" />
            {suggestion.label}
          </Badge>
        ))}
      </div>
    </div>
  );
};