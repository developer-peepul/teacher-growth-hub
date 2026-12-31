// Full lesson content for every course, in English and Hindi.
// Keep this file as the single source of truth for course text; the
// catalog in lib/courses.ts derives lesson counts from it.

import { hasModules, modules, type Question } from "./modules";

export type Lesson = {
  start?: number;
  questions?: Question[];
  title: string;
  duration: string;
  content: string[];
  activity: string;
};

export type Course = {
  youtube?: string;
  summary?: string[];
  title: string;
  category: string;
  description: string;
  duration: string;
  level: string;
  lessons: Lesson[];
};

export type HindiCourse = {
  summary?: string[];
  title: string;
  category: string;
  description: string;
  level: string;
  lessons: {
    title: string;
    content: string[];
    activity: string;
    questions?: Question[];
  }[];
};

export const courseData: Record<string, Course> = {
  "1": {
    title: "Activity-Based Learning",
    category: "Teaching Methods",
    description: "Make classroom learning interactive through meaningful activities.",
    duration: "2 hours",
    level: "Beginner",
    lessons: [
      {
        title: "Understanding Activity-Based Learning",
        duration: "15 min",
        content: [
          "Activity-based learning allows students to learn by doing rather than only listening.",
          "Students participate in discussions, experiments, projects and collaborative tasks.",
          "The teacher guides learning and helps students connect activities with concepts."
        ],
        activity: "Think of one topic you currently teach. How could you introduce it through a simple classroom activity?"
      },
      {
        title: "Planning Classroom Activities",
        duration: "20 min",
        content: [
          "Start with a clear learning objective.",
          "Choose an activity suitable for your students' age, classroom size and available resources.",
          "Explain instructions clearly and decide how students will demonstrate what they have learned."
        ],
        activity: "Design a 10-minute activity for a topic in your subject."
      },
      {
        title: "Group Learning and Participation",
        duration: "20 min",
        content: [
          "Group activities encourage communication and shared problem-solving.",
          "Give each student a meaningful role so that participation is distributed.",
          "Use short discussions and group presentations to check understanding."
        ],
        activity: "Plan a group activity in which every student has a specific responsibility."
      },
      {
        title: "Applying Learning in Your Classroom",
        duration: "15 min",
        content: [
          "Choose one activity and try it with your students.",
          "Observe student participation and identify what worked well.",
          "Use your observations to improve the next classroom activity."
        ],
        activity: "Try one activity in your classroom and record what happened."
      }
    ]
  },

  "2": {
    title: "Inclusive Classroom Practices",
    category: "Inclusive Education",
    description: "Create supportive classrooms for students with different learning needs.",
    duration: "3 hours",
    level: "Intermediate",
    lessons: [
      {
        title: "Understanding Different Learning Needs",
        duration: "20 min",
        content: [
          "Students may understand and express ideas in different ways.",
          "Some students benefit from visual explanations, while others learn through discussion or practice.",
          "An inclusive classroom recognises these differences."
        ],
        activity: "Identify two different ways your students prefer to learn."
      },
      {
        title: "Creating an Inclusive Environment",
        duration: "20 min",
        content: [
          "Build a classroom where students feel respected and comfortable participating.",
          "Use clear instructions and encourage respectful communication.",
          "Ensure that classroom activities offer meaningful opportunities for everyone."
        ],
        activity: "Identify one change that could make your classroom more welcoming."
      },
      {
        title: "Adapting Teaching Methods",
        duration: "20 min",
        content: [
          "Use different ways to explain the same concept.",
          "Break complex instructions into smaller steps.",
          "Provide additional practice or alternative ways for students to demonstrate understanding."
        ],
        activity: "Adapt one lesson to support students with different learning needs."
      }
    ]
  },

  "3": {
    title: "Creative Teaching Methods",
    category: "Teaching Methods",
    description: "Discover creative ways to explain difficult concepts.",
    duration: "2 hours",
    level: "Beginner",
    lessons: [
      {
        title: "Making Lessons Creative",
        duration: "15 min",
        content: [
          "Creative teaching connects concepts with familiar experiences.",
          "Stories, examples and demonstrations can make abstract ideas easier to understand.",
          "Choose creative methods that support the learning objective."
        ],
        activity: "Choose one difficult concept and think of a familiar example to explain it."
      },
      {
        title: "Using Stories and Examples",
        duration: "20 min",
        content: [
          "Stories help students connect information with real situations.",
          "Local examples can make lessons more relatable.",
          "Ask questions during storytelling to encourage thinking."
        ],
        activity: "Prepare a short story to introduce one topic from your subject."
      },
      {
        title: "Learning Through Demonstrations",
        duration: "20 min",
        content: [
          "Demonstrations make processes and concepts visible.",
          "Use simple materials available in your classroom.",
          "Invite students to explain what they observe."
        ],
        activity: "Plan a simple demonstration using materials already available to you."
      }
    ]
  },

  "4": {
    title: "Managing Large Classrooms",
    category: "Classroom Strategies",
    description: "Practical ways to manage classrooms and engage students.",
    duration: "2 hours",
    level: "Intermediate",
    lessons: [
      {
        title: "Understanding Classroom Management",
        duration: "15 min",
        content: [
          "Classroom management creates an environment where students can learn effectively.",
          "Clear expectations and predictable routines help reduce confusion.",
          "Positive relationships support better classroom participation."
        ],
        activity: "Identify one classroom routine that could be made clearer."
      },
      {
        title: "Engaging Large Groups",
        duration: "20 min",
        content: [
          "Use short questions to involve students throughout the lesson.",
          "Pair discussions allow more students to participate.",
          "Use group responsibilities to distribute classroom tasks."
        ],
        activity: "Plan a pair-based discussion for your next lesson."
      },
      {
        title: "Managing Time and Participation",
        duration: "20 min",
        content: [
          "Divide lessons into clear stages.",
          "Use simple signals to manage transitions between activities.",
          "Set manageable time limits for classroom tasks."
        ],
        activity: "Prepare a simple time plan for one of your lessons."
      }
    ]
  },

  "5": {
    title: "Digital Tools for Teaching",
    category: "Digital Teaching",
    description: "Explore useful digital tools for everyday teaching.",
    duration: "2 hours",
    level: "Beginner",
    lessons: [
      {
        title: "Introduction to Digital Teaching",
        duration: "15 min",
        content: [
          "Digital tools can support explanations, practice and communication.",
          "Technology should support the learning objective rather than distract from it.",
          "Choose tools according to access, connectivity and classroom needs."
        ],
        activity: "Identify one teaching task where a digital tool could help."
      },
      {
        title: "Using Digital Resources",
        duration: "20 min",
        content: [
          "Videos, presentations and digital worksheets can support classroom explanations.",
          "Check the accuracy and suitability of resources before using them.",
          "Prepare an offline alternative when internet access is uncertain."
        ],
        activity: "Find or prepare one digital resource for an upcoming lesson."
      },
      {
        title: "Planning Technology-Supported Lessons",
        duration: "20 min",
        content: [
          "Begin with the concept students need to understand.",
          "Select a suitable digital resource.",
          "Plan how students will interact with the resource and demonstrate learning."
        ],
        activity: "Prepare a short lesson plan using one digital resource."
      }
    ]
  },

  "6": {
    title: "Reflective Teaching Practices",
    category: "Professional Development",
    description: "Reflect on classroom experiences and improve your teaching.",
    duration: "1.5 hours",
    level: "Beginner",
    lessons: [
      {
        title: "Understanding Reflection",
        duration: "15 min",
        content: [
          "Reflection means examining classroom experiences to understand what happened.",
          "It helps teachers identify strengths and areas for improvement.",
          "Reflection should focus on learning rather than blame."
        ],
        activity: "Think about one recent lesson that went particularly well."
      },
      {
        title: "Learning from Classroom Experiences",
        duration: "20 min",
        content: [
          "Observe how students respond to teaching methods.",
          "Notice which explanations or activities support understanding.",
          "Use classroom evidence to guide future decisions."
        ],
        activity: "Write down one observation from a recent classroom experience."
      },
      {
        title: "Setting Improvement Goals",
        duration: "20 min",
        content: [
          "Choose one realistic area for improvement.",
          "Set a small goal that can be practised in your next few lessons.",
          "Review your progress and adjust your approach."
        ],
        activity: "Set one teaching improvement goal for the coming week."
      }
    ]
  }
};

export const hindiCourseData: Record<string, HindiCourse> = {
  "1": {
    title: "गतिविधि-आधारित शिक्षण",
    category: "शिक्षण विधियाँ",
    description: "अर्थपूर्ण गतिविधियों के माध्यम से कक्षा में सीखने को रोचक और सहभागितापूर्ण बनाएँ।",
    level: "शुरुआती",
    lessons: [
      {
        title: "गतिविधि-आधारित शिक्षण को समझना",
        content: [
          "गतिविधि-आधारित शिक्षण में विद्यार्थी केवल सुनने के बजाय स्वयं करके सीखते हैं।",
          "विद्यार्थी चर्चा, प्रयोग, परियोजनाओं और समूह गतिविधियों में भाग लेते हैं।",
          "शिक्षक सीखने की प्रक्रिया में मार्गदर्शन करते हैं और गतिविधियों को विषयों से जोड़ते हैं।"
        ],
        activity: "अपने द्वारा पढ़ाए जाने वाले किसी एक विषय के बारे में सोचें। आप उसे एक सरल कक्षा गतिविधि के माध्यम से कैसे शुरू कर सकते हैं?"
      },
      {
        title: "कक्षा की गतिविधियों की योजना बनाना",
        content: [
          "सबसे पहले सीखने का स्पष्ट उद्देश्य तय करें।",
          "विद्यार्थियों की उम्र, कक्षा के आकार और उपलब्ध संसाधनों के अनुसार गतिविधि चुनें।",
          "निर्देश स्पष्ट रूप से समझाएँ और तय करें कि विद्यार्थी अपनी सीख को कैसे दिखाएँगे।"
        ],
        activity: "अपने विषय के किसी एक पाठ के लिए 10 मिनट की गतिविधि तैयार करें।"
      },
      {
        title: "समूह में सीखना और सहभागिता",
        content: [
          "समूह गतिविधियाँ संवाद और मिलकर समस्याओं को हल करने की क्षमता बढ़ाती हैं।",
          "हर विद्यार्थी को एक उपयोगी जिम्मेदारी दें ताकि सभी भाग ले सकें।",
          "समझ की जाँच के लिए छोटी चर्चाओं और समूह प्रस्तुतियों का उपयोग करें।"
        ],
        activity: "ऐसी समूह गतिविधि की योजना बनाएँ जिसमें प्रत्येक विद्यार्थी की एक निश्चित जिम्मेदारी हो।"
      },
      {
        title: "सीख को अपनी कक्षा में लागू करना",
        content: [
          "एक गतिविधि चुनें और उसे अपने विद्यार्थियों के साथ करके देखें।",
          "विद्यार्थियों की भागीदारी पर ध्यान दें और पहचानें कि क्या अच्छा रहा।",
          "अपने अनुभवों के आधार पर अगली गतिविधि को बेहतर बनाएँ।"
        ],
        activity: "अपनी कक्षा में एक गतिविधि करवाएँ और लिखें कि उसका अनुभव कैसा रहा।"
      }
    ]
  },

  "2": {
    title: "समावेशी कक्षा अभ्यास",
    category: "समावेशी शिक्षा",
    description: "विभिन्न सीखने की आवश्यकताओं वाले विद्यार्थियों के लिए सहयोगपूर्ण कक्षा बनाएँ।",
    level: "मध्यम",
    lessons: [
      {
        title: "सीखने की विभिन्न आवश्यकताओं को समझना",
        content: [
          "विद्यार्थी अलग-अलग तरीकों से विचारों को समझ और व्यक्त कर सकते हैं।",
          "कुछ विद्यार्थी चित्रों से बेहतर सीखते हैं, जबकि कुछ चर्चा या अभ्यास से।",
          "एक समावेशी कक्षा इन भिन्नताओं को पहचानती है।"
        ],
        activity: "अपने विद्यार्थियों के सीखने के दो अलग-अलग तरीकों की पहचान करें।"
      },
      {
        title: "समावेशी वातावरण बनाना",
        content: [
          "ऐसी कक्षा बनाएँ जहाँ विद्यार्थी सम्मानित और सहज महसूस करें।",
          "निर्देश स्पष्ट रखें और सम्मानजनक संवाद को बढ़ावा दें।",
          "सुनिश्चित करें कि सभी विद्यार्थियों को गतिविधियों में भाग लेने का अवसर मिले।"
        ],
        activity: "ऐसे एक बदलाव की पहचान करें जिससे आपकी कक्षा अधिक स्वागतपूर्ण बन सके।"
      },
      {
        title: "शिक्षण विधियों में बदलाव करना",
        content: [
          "एक ही अवधारणा को समझाने के लिए अलग-अलग तरीकों का उपयोग करें।",
          "जटिल निर्देशों को छोटे-छोटे चरणों में बाँटें।",
          "विद्यार्थियों को अतिरिक्त अभ्यास या अपनी समझ दिखाने के वैकल्पिक तरीके दें।"
        ],
        activity: "विभिन्न आवश्यकताओं वाले विद्यार्थियों की सहायता के लिए अपने किसी एक पाठ में बदलाव करें।"
      }
    ]
  },

  "3": {
    title: "रचनात्मक शिक्षण विधियाँ",
    category: "शिक्षण विधियाँ",
    description: "कठिन अवधारणाओं को समझाने के रचनात्मक तरीके जानें।",
    level: "शुरुआती",
    lessons: [
      {
        title: "पाठों को रचनात्मक बनाना",
        content: [
          "रचनात्मक शिक्षण विषयों को विद्यार्थियों के परिचित अनुभवों से जोड़ता है।",
          "कहानियाँ, उदाहरण और प्रदर्शन कठिन अवधारणाओं को सरल बना सकते हैं।",
          "ऐसे रचनात्मक तरीके चुनें जो सीखने के उद्देश्य में सहायक हों।"
        ],
        activity: "किसी कठिन अवधारणा को चुनें और उसे समझाने के लिए एक परिचित उदाहरण सोचें।"
      },
      {
        title: "कहानियों और उदाहरणों का उपयोग",
        content: [
          "कहानियाँ विद्यार्थियों को जानकारी को वास्तविक परिस्थितियों से जोड़ने में मदद करती हैं।",
          "स्थानीय उदाहरण पाठ को अधिक उपयोगी और समझने योग्य बनाते हैं।",
          "कहानी सुनाते समय प्रश्न पूछें ताकि विद्यार्थी सोच सकें।"
        ],
        activity: "अपने विषय के किसी एक पाठ की शुरुआत करने के लिए एक छोटी कहानी तैयार करें।"
      },
      {
        title: "प्रदर्शन के माध्यम से सीखना",
        content: [
          "प्रदर्शन के माध्यम से प्रक्रियाओं और अवधारणाओं को प्रत्यक्ष रूप से समझाया जा सकता है।",
          "कक्षा में उपलब्ध सरल सामग्रियों का उपयोग करें।",
          "विद्यार्थियों को यह समझाने के लिए प्रोत्साहित करें कि उन्होंने क्या देखा।"
        ],
        activity: "कक्षा में उपलब्ध सामग्रियों से एक सरल प्रदर्शन की योजना बनाएँ।"
      }
    ]
  },

  "4": {
    title: "बड़ी कक्षाओं का प्रबंधन",
    category: "कक्षा प्रबंधन",
    description: "कक्षा को व्यवस्थित रखने और विद्यार्थियों को सक्रिय बनाने के व्यावहारिक तरीके।",
    level: "मध्यम",
    lessons: [
      {
        title: "कक्षा प्रबंधन को समझना",
        content: [
          "कक्षा प्रबंधन ऐसा वातावरण बनाता है जहाँ विद्यार्थी प्रभावी ढंग से सीख सकें।",
          "स्पष्ट अपेक्षाएँ और नियमित दिनचर्या भ्रम को कम करती हैं।",
          "सकारात्मक संबंध कक्षा में बेहतर सहभागिता को बढ़ावा देते हैं।"
        ],
        activity: "कक्षा की ऐसी एक दिनचर्या पहचानें जिसे और स्पष्ट बनाया जा सकता है।"
      },
      {
        title: "बड़े समूहों को सक्रिय रखना",
        content: [
          "पाठ के दौरान छोटे-छोटे प्रश्न पूछकर विद्यार्थियों को शामिल करें।",
          "जोड़ी में चर्चा करने से अधिक विद्यार्थियों को भाग लेने का अवसर मिलता है।",
          "समूह में जिम्मेदारियाँ बाँटकर कक्षा के कार्यों को व्यवस्थित करें।"
        ],
        activity: "अपने अगले पाठ के लिए जोड़ी में चर्चा की योजना बनाएँ।"
      },
      {
        title: "समय और सहभागिता का प्रबंधन",
        content: [
          "पाठ को स्पष्ट चरणों में बाँटें।",
          "गतिविधियों के बीच बदलाव के लिए सरल संकेतों का उपयोग करें।",
          "कक्षा के कार्यों के लिए उचित समय सीमा तय करें।"
        ],
        activity: "अपने किसी एक पाठ के लिए समय-सारणी तैयार करें।"
      }
    ]
  },

  "5": {
    title: "शिक्षण के लिए डिजिटल उपकरण",
    category: "डिजिटल शिक्षण",
    description: "रोजमर्रा के शिक्षण में उपयोगी डिजिटल उपकरणों को जानें।",
    level: "शुरुआती",
    lessons: [
      {
        title: "डिजिटल शिक्षण का परिचय",
        content: [
          "डिजिटल उपकरण समझाने, अभ्यास करने और संवाद में सहायता कर सकते हैं।",
          "तकनीक का उद्देश्य सीखने में सहायता करना होना चाहिए, ध्यान भटकाना नहीं।",
          "उपकरण चुनते समय उपलब्धता, इंटरनेट और कक्षा की आवश्यकताओं का ध्यान रखें।"
        ],
        activity: "ऐसे एक शिक्षण कार्य की पहचान करें जिसमें डिजिटल उपकरण मदद कर सकता है।"
      },
      {
        title: "डिजिटल संसाधनों का उपयोग",
        content: [
          "वीडियो, प्रस्तुतियाँ और डिजिटल कार्यपत्रक पाठ को समझाने में सहायक हो सकते हैं।",
          "उपयोग करने से पहले संसाधनों की सटीकता और उपयुक्तता जाँचें।",
          "इंटरनेट उपलब्ध न होने की स्थिति के लिए ऑफलाइन विकल्प तैयार रखें।"
        ],
        activity: "आने वाले किसी पाठ के लिए एक डिजिटल संसाधन खोजें या तैयार करें।"
      },
      {
        title: "तकनीक की सहायता से पाठ की योजना बनाना",
        content: [
          "सबसे पहले तय करें कि विद्यार्थियों को कौन-सी अवधारणा समझनी है।",
          "उसके अनुसार उपयुक्त डिजिटल संसाधन चुनें।",
          "योजना बनाएँ कि विद्यार्थी संसाधन का उपयोग कैसे करेंगे और अपनी सीख कैसे दिखाएँगे।"
        ],
        activity: "एक डिजिटल संसाधन का उपयोग करके छोटा पाठ तैयार करें।"
      }
    ]
  },

  "6": {
    title: "चिंतनशील शिक्षण अभ्यास",
    category: "व्यावसायिक विकास",
    description: "कक्षा के अनुभवों पर विचार करें और अपने शिक्षण को बेहतर बनाएँ।",
    level: "शुरुआती",
    lessons: [
      {
        title: "आत्मचिंतन को समझना",
        content: [
          "आत्मचिंतन का अर्थ है कक्षा के अनुभवों पर विचार करके समझना कि क्या हुआ।",
          "इससे शिक्षक अपनी खूबियों और सुधार की आवश्यकताओं को पहचान सकते हैं।",
          "आत्मचिंतन का उद्देश्य सीखना होना चाहिए, किसी को दोष देना नहीं।"
        ],
        activity: "अपने हाल के किसी पाठ के बारे में सोचें जो बहुत अच्छा रहा हो।"
      },
      {
        title: "कक्षा के अनुभवों से सीखना",
        content: [
          "ध्यान दें कि विद्यार्थी आपकी शिक्षण विधियों पर कैसी प्रतिक्रिया देते हैं।",
          "पहचानें कि कौन-से उदाहरण और गतिविधियाँ समझ विकसित करने में सहायक हैं।",
          "अपने अगले शिक्षण निर्णयों में कक्षा के अनुभवों का उपयोग करें।"
        ],
        activity: "कक्षा के किसी हाल के अनुभव से मिली एक सीख लिखें।"
      },
      {
        title: "सुधार के लक्ष्य तय करना",
        content: [
          "सुधार के लिए एक वास्तविक और उपयोगी क्षेत्र चुनें।",
          "ऐसा छोटा लक्ष्य तय करें जिसका अभ्यास अगले कुछ पाठों में किया जा सके।",
          "अपनी प्रगति की समीक्षा करें और आवश्यकतानुसार बदलाव करें।"
        ],
        activity: "आने वाले सप्ताह के लिए शिक्षण सुधार का एक लक्ष्य तय करें।"
      }
    ]
  }
};

// Modules made from the training videos replace the built-in courses.
if (hasModules) {
  for (const key of Object.keys(courseData)) {
    delete courseData[key];
    delete hindiCourseData[key];
  }
  for (const [id, m] of Object.entries(modules)) {
    const shared = { category: m.category, duration: `${m.minutes} min`, level: "Beginner" };
    courseData[id] = {
      ...shared,
      youtube: m.youtube,
      title: m.en.title,
      description: m.en.description,
      summary: m.en.summary,
      lessons: m.en.lessons.map((lesson) => ({ ...lesson, duration: "" })),
    };
    hindiCourseData[id] = {
      category: m.category,
      level: "शुरुआती",
      title: m.hi.title,
      description: m.hi.description,
      summary: m.hi.summary,
      lessons: m.hi.lessons,
    };
  }
}
