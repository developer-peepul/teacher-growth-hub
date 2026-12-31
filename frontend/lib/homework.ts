// Homework shown after the last lesson of each course. The course ids, checklist
// ids and video settings are also in backend/homework.py, which does the checking.

import { hasModules, modules } from "./modules";

export const homeworkByCourse: Record<
  string,
  {
    video: "required" | "optional" | "none";
    // Optional link to a "how to do it" video (YouTube etc.).
    helpVideoUrl: string;
    en: HomeworkText;
    hi: HomeworkText;
  }
> = {
  "1": {
    video: "optional",
    helpVideoUrl: "",
    en: {
      "title": "Homework: plan a classroom activity",
      "intro": "Plan a 10-minute activity for one topic you teach, and try it if you can.",
      "steps": [
        "Choose a topic and write the learning objective.",
        "List the materials and the steps, including what students do.",
        "Say how you will check what they learned.",
        "If you try it, you may add a short video."
      ],
      "answerLabel": "Your activity plan",
      "placeholder": "Topic and class:\nObjective:\nMaterials:\nSteps:\nHow I will check learning:",
      "checklist": {
        "objective": "Clear learning objective",
        "materials": "Suitable, easy materials",
        "steps": "Clear steps with a role for students",
        "check": "A way to check learning"
      }
    },
    hi: {
      "title": "गृहकार्य: कक्षा गतिविधि की योजना",
      "intro": "अपने पढ़ाए जाने वाले किसी एक विषय के लिए 10 मिनट की गतिविधि बनाएँ, और हो सके तो कक्षा में आज़माएँ।",
      "steps": [
        "विषय चुनें और सीखने का उद्देश्य लिखें।",
        "सामग्री और चरण लिखें, और बताएँ कि विद्यार्थी क्या करेंगे।",
        "बताएँ कि आप सीख की जाँच कैसे करेंगे।",
        "आज़माने पर चाहें तो छोटा वीडियो जोड़ें।"
      ],
      "answerLabel": "आपकी गतिविधि योजना",
      "placeholder": "विषय और कक्षा:\nउद्देश्य:\nसामग्री:\nचरण:\nसीख की जाँच:",
      "checklist": {
        "objective": "स्पष्ट सीखने का उद्देश्य",
        "materials": "उपयुक्त और आसान सामग्री",
        "steps": "विद्यार्थियों की भूमिका सहित स्पष्ट चरण",
        "check": "सीख जाँचने का तरीका"
      }
    },
  },
  "2": {
    video: "none",
    helpVideoUrl: "",
    en: {
      "title": "Homework: adapt a lesson",
      "intro": "Adapt one lesson so that students with different learning needs can take part.",
      "steps": [
        "Choose a lesson you teach.",
        "Describe two different learning needs in your class.",
        "Write how you will explain the concept and how students can show what they understood."
      ],
      "answerLabel": "Your adapted lesson",
      "placeholder": "Lesson, class and concept:\nLearning needs:\nDifferent ways I will explain:\nWays students can show understanding:",
      "checklist": {
        "lesson": "Lesson, class and concept named",
        "needs": "Two different learning needs",
        "ways": "More than one way of explaining",
        "response": "More than one way to show understanding"
      }
    },
    hi: {
      "title": "गृहकार्य: पाठ में बदलाव",
      "intro": "किसी एक पाठ को इस तरह बदलें कि अलग-अलग सीखने की आवश्यकताओं वाले विद्यार्थी भाग ले सकें।",
      "steps": [
        "अपना कोई एक पाठ चुनें।",
        "अपनी कक्षा की दो अलग सीखने की आवश्यकताएँ बताएँ।",
        "लिखें कि आप अवधारणा कैसे समझाएँगे और विद्यार्थी अपनी समझ कैसे दिखाएँगे।"
      ],
      "answerLabel": "आपका बदला हुआ पाठ",
      "placeholder": "पाठ, कक्षा और अवधारणा:\nसीखने की आवश्यकताएँ:\nसमझाने के अलग तरीके:\nसमझ दिखाने के तरीके:",
      "checklist": {
        "lesson": "पाठ, कक्षा और अवधारणा",
        "needs": "दो अलग सीखने की आवश्यकताएँ",
        "ways": "समझाने के एक से अधिक तरीके",
        "response": "समझ दिखाने के एक से अधिक तरीके"
      }
    },
  },
  "3": {
    video: "required",
    helpVideoUrl: "",
    en: {
      "title": "Homework: teach with a story or demonstration",
      "intro": "Explain one difficult concept with a story or demonstration, and record yourself presenting it in 2–3 minutes.",
      "steps": [
        "Choose one difficult concept.",
        "Plan a story or demonstration with a familiar example.",
        "Record yourself presenting it, and ask at least one thinking question.",
        "Write your plan below and attach the video."
      ],
      "answerLabel": "Your plan",
      "placeholder": "Concept and class:\nStory or demonstration:\nFamiliar example:\nQuestion I will ask:",
      "checklist": {
        "concept": "Clear concept",
        "method": "Story or demonstration that fits",
        "familiar": "Familiar or local example",
        "question": "A question that makes students think"
      }
    },
    hi: {
      "title": "गृहकार्य: कहानी या प्रदर्शन से पढ़ाएँ",
      "intro": "किसी कठिन अवधारणा को कहानी या प्रदर्शन से समझाएँ और 2–3 मिनट की अपनी प्रस्तुति रिकॉर्ड करें।",
      "steps": [
        "एक कठिन अवधारणा चुनें।",
        "परिचित उदाहरण के साथ कहानी या प्रदर्शन तैयार करें।",
        "अपनी प्रस्तुति रिकॉर्ड करें और सोचने वाला कम से कम एक प्रश्न पूछें।",
        "नीचे अपनी योजना लिखें और वीडियो जोड़ें।"
      ],
      "answerLabel": "आपकी योजना",
      "placeholder": "अवधारणा और कक्षा:\nकहानी या प्रदर्शन:\nपरिचित उदाहरण:\nपूछा जाने वाला प्रश्न:",
      "checklist": {
        "concept": "स्पष्ट अवधारणा",
        "method": "उपयुक्त कहानी या प्रदर्शन",
        "familiar": "परिचित या स्थानीय उदाहरण",
        "question": "सोचने वाला प्रश्न"
      }
    },
  },
  "4": {
    video: "none",
    helpVideoUrl: "",
    en: {
      "title": "Homework: time plan for a large class",
      "intro": "Make a time plan for one lesson in a large class.",
      "steps": [
        "Divide the lesson into stages and give each a time.",
        "Add a signal or routine for changing activities.",
        "Include pair or group work and student responsibilities."
      ],
      "answerLabel": "Your time plan",
      "placeholder": "Lesson and class size:\nStages and minutes:\nSignal or routine:\nPair or group work:\nStudent responsibilities:",
      "checklist": {
        "stages": "Stages with a time for each",
        "routine": "Routine or signal for transitions",
        "pairs": "Pair or group work",
        "roles": "Student responsibilities"
      }
    },
    hi: {
      "title": "गृहकार्य: बड़ी कक्षा की समय योजना",
      "intro": "बड़ी कक्षा के किसी एक पाठ की समय योजना बनाएँ।",
      "steps": [
        "पाठ को चरणों में बाँटें और हर चरण का समय लिखें।",
        "गतिविधि बदलने के लिए संकेत या दिनचर्या जोड़ें।",
        "जोड़ी या समूह कार्य और विद्यार्थियों की ज़िम्मेदारियाँ शामिल करें।"
      ],
      "answerLabel": "आपकी समय योजना",
      "placeholder": "पाठ और विद्यार्थियों की संख्या:\nचरण और मिनट:\nसंकेत या दिनचर्या:\nजोड़ी या समूह कार्य:\nविद्यार्थियों की ज़िम्मेदारियाँ:",
      "checklist": {
        "stages": "हर चरण के समय सहित चरण",
        "routine": "बदलाव के लिए संकेत या दिनचर्या",
        "pairs": "जोड़ी या समूह कार्य",
        "roles": "विद्यार्थियों की ज़िम्मेदारियाँ"
      }
    },
  },
  "5": {
    video: "required",
    helpVideoUrl: "",
    en: {
      title: "Homework: ScratchJr maze project",
      intro:
        "Make a maze with a rabbit at one end and grass at the other. Four direction buttons move the rabbit one step each. When the rabbit reaches the grass, the grass disappears and “YOU WON!” appears. If the rabbit hits a maze line, a second page shows “GAME OVER”.",
      steps: [
        "Read the task carefully and write an algorithm for the project.",
        "Build the project in ScratchJr and run it.",
        "Record a video of the project running. Show all four buttons, a win and a game over.",
        "Write your algorithm below, attach the video and submit.",
      ],
      answerLabel: "Your algorithm",
      placeholder:
        "1. Start\n2. When the up button is tapped, move the rabbit up one step\n3. ...",
      checklist: {
        maze: "Maze with the rabbit at one end and grass at the other",
        buttons: "Four direction buttons",
        movement: "Each tap moves the rabbit one step",
        grass: "Grass disappears when reached",
        you_won: "“YOU WON!” appears",
        game_over: "Hitting a line shows “GAME OVER” on a second page",
      },
    },
    hi: {
      title: "गृहकार्य: ScratchJr भूलभुलैया प्रोजेक्ट",
      intro:
        "एक भूलभुलैया बनाएँ जिसके एक सिरे पर खरगोश और दूसरे पर घास हो। चार दिशा बटन खरगोश को एक-एक कदम चलाते हैं। खरगोश के घास तक पहुँचने पर घास गायब हो जाए और “YOU WON!” दिखाई दे। खरगोश भूलभुलैया की रेखा से टकराए तो दूसरे पेज पर “GAME OVER” दिखाई दे।",
      steps: [
        "स्क्रिप्ट को ध्यान से पढ़ें और प्रोजेक्ट का एल्गोरिदम लिखें।",
        "ScratchJr में प्रोजेक्ट बनाएँ और उसे चलाकर देखें।",
        "चलते हुए प्रोजेक्ट का वीडियो रिकॉर्ड करें। चारों बटन, जीत और गेम ओवर दिखाएँ।",
        "नीचे अपना एल्गोरिदम लिखें, वीडियो जोड़ें और जमा करें।",
      ],
      answerLabel: "आपका एल्गोरिदम",
      placeholder:
        "1. शुरू करें\n2. ऊपर वाला बटन दबाने पर खरगोश एक कदम ऊपर जाए\n3. ...",
      checklist: {
        maze: "भूलभुलैया, एक सिरे पर खरगोश और दूसरे पर घास",
        buttons: "चार दिशा बटन",
        movement: "हर टैप पर खरगोश एक कदम चलता है",
        grass: "पहुँचने पर घास गायब होती है",
        you_won: "“YOU WON!” दिखाई देता है",
        game_over: "रेखा से टकराने पर दूसरे पेज पर “GAME OVER”",
      },
    },
  },
  "6": {
    video: "none",
    helpVideoUrl: "",
    en: {
      "title": "Homework: reflect on a lesson",
      "intro": "Reflect on one recent lesson and set a goal for the coming week.",
      "steps": [
        "Describe what happened.",
        "Note what you saw your students do or say.",
        "Explain what worked, what did not, and set one small goal."
      ],
      "answerLabel": "Your reflection",
      "placeholder": "What happened:\nWhat I observed:\nWhat worked and what did not:\nMy goal and how I will review it:",
      "checklist": {
        "what": "What happened",
        "evidence": "Evidence from students",
        "analysis": "What worked, what did not, and why",
        "goal": "One realistic goal with a review"
      }
    },
    hi: {
      "title": "गृहकार्य: पाठ पर चिंतन",
      "intro": "हाल के किसी पाठ पर चिंतन करें और आने वाले सप्ताह का लक्ष्य तय करें।",
      "steps": [
        "बताएँ कि क्या हुआ।",
        "लिखें कि आपने विद्यार्थियों को क्या करते या कहते देखा।",
        "बताएँ कि क्या काम आया, क्या नहीं, और एक छोटा लक्ष्य तय करें।"
      ],
      "answerLabel": "आपका चिंतन",
      "placeholder": "क्या हुआ:\nमैंने क्या देखा:\nक्या काम आया और क्या नहीं:\nमेरा लक्ष्य और उसकी समीक्षा:",
      "checklist": {
        "what": "क्या हुआ",
        "evidence": "विद्यार्थियों से मिला प्रमाण",
        "analysis": "क्या काम आया, क्या नहीं, और क्यों",
        "goal": "समीक्षा सहित एक व्यावहारिक लक्ष्य"
      }
    },
  },
};

export type HomeworkText = {
  title: string;
  intro: string;
  steps: string[];
  answerLabel: string;
  placeholder: string;
  checklist: Record<string, string>;
};

// Homework from the video modules replaces the built-in list.
if (hasModules) {
  for (const key of Object.keys(homeworkByCourse)) delete homeworkByCourse[key];
  for (const [id, m] of Object.entries(modules)) {
    homeworkByCourse[id] = {
      video: m.video,
      helpVideoUrl: "",
      en: m.en.homework,
      hi: m.hi.homework,
    };
  }
}
