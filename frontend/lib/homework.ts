// Homework shown on a course page. The same course ids and checklist ids are
// used in backend/homework.py, which does the checking.

export const homeworkByCourse: Record<
  string,
  {
    // Optional link to a "how to do it" video (YouTube etc.).
    helpVideoUrl: string;
    en: HomeworkText;
    hi: HomeworkText;
  }
> = {
  "5": {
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
};

export type HomeworkText = {
  title: string;
  intro: string;
  steps: string[];
  checklist: Record<string, string>;
};
