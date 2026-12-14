// FILE: frontend/app/course/[id]/page.tsx

"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type Lesson = {
  title: string;
  duration: string;
  content: string[];
  activity: string;
};

type Course = {
  title: string;
  category: string;
  description: string;
  duration: string;
  level: string;
  lessons: Lesson[];
};

type HindiCourse = {
  title: string;
  category: string;
  description: string;
  level: string;
  lessons: {
    title: string;
    content: string[];
    activity: string;
  }[];
};

const courseData: Record<string, Course> = {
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

const hindiCourseData: Record<string, HindiCourse> = {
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
        activity: "अपने हाल के किसी ऐसे पाठ के बारे में सोचें जो बहुत अच्छा रहा हो।"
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


export default function CoursePage() {
  return (
    <Suspense
      fallback={
        <main className="font-sans min-h-screen bg-[#F7F5FA] flex items-center justify-center">
          <p className="text-[#081849]">Loading course...</p>
        </main>
      }
    >
      <CourseContent />
    </Suspense>
  );
}

function CourseContent() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const course = courseData[id];
  const hindiCourse = hindiCourseData[id];

  const [language, setLanguage] = useState<"en" | "hi">("en");

  useEffect(() => {
    if (localStorage.getItem("language") === "hi") setLanguage("hi");
  }, []);
  const [activeLesson, setActiveLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [reflection, setReflection] = useState("");
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reflectionLoading, setReflectionLoading] = useState(false);
  const [reflectionSaving, setReflectionSaving] = useState(false);
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [reflectionError, setReflectionError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProgress() {
      if (!course) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        if (isMounted) {
          setError("Please log in to view and save your course progress.");
          setLoading(false);
        }
        return;
      }

      const userId = authData.user.id;

      const { data, error: progressError } = await supabase
        .from("course_progress")
        .select("completed_lessons")
        .eq("teacher_id", userId)
        .eq("course_id", id)
        .maybeSingle();

      if (!isMounted) return;

      if (progressError) {
        setError("Could not load your progress. Please refresh the page.");
        setLoading(false);
        return;
      }

      const savedLessons = (data?.completed_lessons ?? [])
        .map((value: string) => Number(value))
        .filter(
          (value: number) =>
            Number.isInteger(value) &&
            value >= 0 &&
            value < course.lessons.length
        );

      setTeacherId(userId);
      setCompletedLessons(savedLessons);

      const firstIncomplete = course.lessons.findIndex(
        (_, index) => !savedLessons.includes(index)
      );

      setActiveLesson(
        firstIncomplete !== -1
          ? firstIncomplete
          : course.lessons.length - 1
      );

      setLoading(false);
    }

    loadProgress();

    return () => {
      isMounted = false;
    };
  }, [id, course]);

  useEffect(() => {
    if (!teacherId || !course) return;

    let isMounted = true;

    async function loadReflection() {
      setReflectionLoading(true);
      setReflectionError("");
      setReflectionSaved(false);

      const { data, error: loadError } = await supabase
        .from("lesson_reflections")
        .select("reflection")
        .eq("teacher_id", teacherId)
        .eq("course_id", id)
        .eq("lesson_index", activeLesson)
        .maybeSingle();

      if (!isMounted) return;

      if (loadError) {
        setReflectionError(
          "Could not load your reflection. Please refresh the page."
        );
      } else {
        setReflection(data?.reflection ?? "");
      }

      setReflectionLoading(false);
    }

    loadReflection();

    return () => {
      isMounted = false;
    };
  }, [teacherId, id, activeLesson, course]);

  if (!course || !hindiCourse) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F7F5FA] text-[#081849]">
        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-8 text-center">
          <h1 className="text-xl font-bold">Course not found</h1>
          <button
            onClick={() => router.push("/learn")}
            className="mt-4 px-5 py-2 bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg"
          >
            Back to Learn
          </button>
        </div>
      </main>
    );
  }

  const displayCourse = language === "hi" ? hindiCourse : course;
  const lesson = displayCourse.lessons[activeLesson];

  const progress = Math.round(
    (completedLessons.length / course.lessons.length) * 100
  );

  const labels = {
    en: {
      back: "← Back to Learn",
      progress: "Your Learning Progress",
      completed: "lessons completed",
      lessons: "Course Lessons",
      lesson: "LESSON",
      of: "OF",
      video: "Video lesson",
      videoMessage: "Video content will be added here.",
      points: "Key Learning Points",
      application: "Classroom Application",
      placeholder: "Write your ideas or classroom experience here...",
      previous: "Previous",
      completedButton: "Lesson Completed",
      completeCourse: "Complete Course",
      markComplete: "Mark Complete & Continue",
      saving: "Saving...",
      loginRequired: "Login required",
      loginMessage: "Please log in to view and save your course progress.",
      goLogin: "Go to Login",
      loading: "Loading your course progress...",
      saveReflection: "Save Reflection",
      savingReflection: "Saving Reflection...",
      reflectionSaved: "Reflection saved successfully.",
      loadingReflection: "Loading your reflection..."
    },
    hi: {
      back: "← सीखने के पृष्ठ पर जाएँ",
      progress: "आपकी सीखने की प्रगति",
      completed: "पाठ पूरे हुए",
      lessons: "पाठ सूची",
      lesson: "पाठ",
      of: "में से",
      video: "वीडियो पाठ",
      videoMessage: "वीडियो सामग्री यहाँ जोड़ी जाएगी।",
      points: "सीखने के मुख्य बिंदु",
      application: "कक्षा में उपयोग",
      placeholder: "अपने विचार या कक्षा का अनुभव यहाँ लिखें...",
      previous: "पिछला",
      completedButton: "पाठ पूरा हुआ",
      completeCourse: "कोर्स पूरा करें",
      markComplete: "पूरा करें और आगे बढ़ें",
      saving: "सहेजा जा रहा है...",
      loginRequired: "लॉगिन आवश्यक है",
      loginMessage: "अपनी प्रगति देखने और सहेजने के लिए कृपया लॉगिन करें।",
      goLogin: "लॉगिन करें",
      loading: "आपकी सीखने की प्रगति लोड हो रही है...",
      saveReflection: "अनुभव सहेजें",
      savingReflection: "सहेजा जा रहा है...",
      reflectionSaved: "आपका अनुभव सफलतापूर्वक सहेजा गया।",
      loadingReflection: "आपका अनुभव लोड हो रहा है..."
    }
  };

  const t = labels[language];

  async function markCompleted() {
    if (!teacherId || saving || reflectionSaving) return;

    const updatedLessons = completedLessons.includes(activeLesson)
      ? completedLessons
      : [...completedLessons, activeLesson];

    setSaving(true);
    setError("");

    const { error: saveError } = await supabase
      .from("course_progress")
      .upsert(
        {
          teacher_id: teacherId,
          course_id: id,
          completed_lessons: updatedLessons.map(String),
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "teacher_id,course_id"
        }
      );

    setSaving(false);

    if (saveError) {
      setError(
        language === "hi"
          ? "आपकी प्रगति सहेजी नहीं जा सकी। कृपया दोबारा प्रयास करें।"
          : "Your progress could not be saved. Please try again."
      );
      return;
    }

    setCompletedLessons(updatedLessons);

    if (activeLesson < course.lessons.length - 1) {
      setActiveLesson(activeLesson + 1);
    }
  }

  async function saveReflection() {
    if (!teacherId || reflectionSaving || reflectionLoading) return;

    setReflectionSaving(true);
    setReflectionError("");
    setReflectionSaved(false);

    const { error: saveError } = await supabase
      .from("lesson_reflections")
      .upsert(
        {
          teacher_id: teacherId,
          course_id: id,
          lesson_index: activeLesson,
          reflection: reflection,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "teacher_id,course_id,lesson_index"
        }
      );

    setReflectionSaving(false);

    if (saveError) {
      setReflectionError(
        language === "hi"
          ? "आपका अनुभव सहेजा नहीं जा सका। कृपया दोबारा प्रयास करें।"
          : "Your reflection could not be saved. Please try again."
      );
      return;
    }

    setReflectionSaved(true);
  }

  if (loading) {
    return (
      <main className="font-sans min-h-screen bg-[#F7F5FA] flex items-center justify-center">
        <p className="text-sm text-[#5B5876]">{t.loading}</p>
      </main>
    );
  }

  if (!teacherId) {
    return (
      <main className="font-sans min-h-screen bg-[#F7F5FA] flex items-center justify-center p-5">
        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-8 text-center max-w-md">
          <h1 className="text-xl font-bold mb-3">{t.loginRequired}</h1>
          <p className="text-sm text-[#5B5876]">{t.loginMessage}</p>
          <button
            onClick={() => router.push("/login")}
            className="mt-5 px-5 py-2 bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg"
          >
            {t.goLogin}
          </button>
        </div>
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => setLanguage(language === "hi" ? "en" : "hi")}
      title={language === "hi" ? "पाठ्यक्रम" : "Course"}
      activePath="/learn"
    >
      <button
        onClick={() => router.push("/learn")}
        className="text-sm font-semibold text-[#213885] mb-4"
      >
        {t.back}
      </button>

      <PageBanner
        eyebrow={displayCourse.category}
        title={displayCourse.title}
        text={displayCourse.description}
        meta={[
          course.duration,
          displayCourse.level,
          `${course.lessons.length} ${language === "hi" ? "पाठ" : "Lessons"}`,
        ]}
      />

      <section className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5 mt-6 mb-7">
        <div className="flex justify-between mb-3">
          <h2 className="font-semibold">{t.progress}</h2>
          <span className="text-sm font-semibold">{progress}%</span>
        </div>

        <div className="w-full bg-[#E9E5ED] rounded-full h-2">
          <div
            className="bg-[#213885] h-2 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-xs text-[#5B5876] mt-2">
          {completedLessons.length} {t.of} {course.lessons.length} {t.completed}
        </p>
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <aside className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5 h-fit">
          <h2 className="font-bold text-lg mb-5">{t.lessons}</h2>

          <div className="space-y-2">
            {displayCourse.lessons.map((item, index) => (
              <button
                key={index}
                onClick={() => setActiveLesson(index)}
                disabled={reflectionSaving}
                className={`w-full text-left p-3 rounded-lg border text-sm transition disabled:opacity-60 ${
                  activeLesson === index
                    ? "bg-[#ECDFD2] border-[#213885]"
                    : "bg-white border-[#E4DFE8] hover:border-[#213885]"
                }`}
              >
                <p className="font-semibold">
                  {index + 1}. {item.title}
                </p>

                <div className="flex justify-between mt-2 text-xs text-[#5B5876]">
                  <span>{course.lessons[index].duration}</span>
                  <span>
                    {completedLessons.includes(index)
                      ? language === "hi" ? "पूरा हुआ" : "Completed"
                      : language === "hi" ? "पाठ" : "Lesson"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-2 bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-6 md:p-8">
          <p className="text-xs font-semibold text-[#893172] mb-3">
            {t.lesson} {activeLesson + 1} {t.of} {course.lessons.length}
          </p>

          <h2 className="text-2xl font-bold mb-5">
            {lesson.title}
          </h2>

          <div className="bg-[#F7F5FA] border border-[#E4DFE8] rounded-xl aspect-video flex flex-col items-center justify-center text-center p-6 mb-7">
            <div className="w-14 h-14 rounded-full bg-[#ECDFD2] flex items-center justify-center text-[#5F3475] mb-3">
                <Icon name="play" />
              </div>

            <h3 className="font-semibold">{t.video}</h3>

            <p className="text-sm text-[#5B5876] mt-2">
              {t.videoMessage}
            </p>
          </div>

          <h3 className="text-lg font-bold mb-4">
            {t.points}
          </h3>

          <div className="space-y-4">
            {lesson.content.map((point, index) => (
              <div key={index} className="flex gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-[#ECDFD2] flex items-center justify-center text-xs font-bold">
                  {index + 1}
                </span>

                <p className="text-sm leading-6">{point}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-[#F7F5FA] border border-[#E4DFE8] rounded-xl p-5">
            <h3 className="font-bold mb-3">
              {t.application}
            </h3>

            <p className="text-sm leading-6">
              {lesson.activity}
            </p>

            <textarea
              value={reflection}
              onChange={(e) => {
                setReflection(e.target.value);
                setReflectionSaved(false);
                setReflectionError("");
              }}
              placeholder={t.placeholder}
              disabled={reflectionLoading || reflectionSaving}
              className="w-full mt-4 p-3 rounded-lg border border-[#E4DFE8] bg-white text-sm outline-none focus:border-[#213885] min-h-28 disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <div className="text-xs">
                {reflectionLoading && (
                  <span className="text-[#081849]">
                    {t.loadingReflection}
                  </span>
                )}

                {reflectionSaved && !reflectionLoading && (
                  <span className="text-green-700">
                    {t.reflectionSaved}
                  </span>
                )}

                {reflectionError && (
                  <span className="text-red-600">
                    {reflectionError}
                  </span>
                )}
              </div>

              <button
                onClick={saveReflection}
                disabled={reflectionLoading || reflectionSaving}
                className="px-4 py-2 bg-[#ECDFD2] border border-[#D5CDE0] text-[#081849] hover:bg-[#E4D3C4] rounded-lg text-sm disabled:opacity-50"
              >
                {reflectionSaving
                  ? t.savingReflection
                  : t.saveReflection}
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}

          <div className="flex justify-between items-center mt-8 pt-5 border-t border-[#E4DFE8] gap-3">
            <button
              onClick={() => {
                setActiveLesson(Math.max(0, activeLesson - 1));
              }}
              disabled={activeLesson === 0 || saving || reflectionSaving}
              className="px-4 py-2 border border-[#E4DFE8] rounded-lg text-sm hover:bg-[#ECDFD2] disabled:opacity-40"
            >
              {t.previous}
            </button>

            <button
              onClick={markCompleted}
              disabled={
                completedLessons.includes(activeLesson) ||
                saving ||
                reflectionSaving
              }
              className="px-5 py-2 bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg text-sm disabled:opacity-50"
            >
              {saving
                ? t.saving
                : completedLessons.includes(activeLesson)
                  ? t.completedButton
                  : activeLesson === course.lessons.length - 1
                    ? t.completeCourse
                    : t.markComplete}
            </button>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

/* ---------- Dashboard layout: sidebar, header and footer ---------- */

const navItems = [
  { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
  { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
  { icon: "sparkles" as const, en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक", path: null },
  { icon: "video" as const, en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: null },
  { icon: "users" as const, en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
  { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
  { icon: "growth" as const, en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
];

type ShellProps = {
  language: "en" | "hi";
  onToggleLanguage: () => void;
  title: string;
  activePath: string;
  children: ReactNode;
};

function DashboardShell({
  language,
  onToggleLanguage,
  title,
  activePath,
  children,
}: ShellProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function loadName() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;

      const user = data.session.user;

      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (active) {
        setName(profile?.full_name || user.email || "Teacher");
      }
    }

    loadName();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="font-sans min-h-screen bg-[#F7F5FA] text-[#081849]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside className="hidden lg:flex w-64 bg-white border-r border-[#E4DFE8] flex-col fixed inset-y-0 left-0 z-20">
          <div className="px-6 py-6 border-b border-[#E4DFE8]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
                TG
              </div>

              <div>
                <p className="font-bold text-lg text-[#081849]">Teacher Growth</p>
                <p className="text-xs text-[#5B5876]">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>
            </div>
          </div>

          <div className="px-3 py-5 flex-1 overflow-y-auto">
            <p className="text-xs uppercase tracking-wider text-[#081849] font-semibold px-3 mb-3">
              {hi ? "मुख्य मेनू" : "MAIN MENU"}
            </p>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = item.path === activePath;

                return (
                  <button
                    key={item.en}
                    type="button"
                    disabled={!item.path}
                    onClick={() => item.path && router.push(item.path)}
                    className={`w-full text-left flex items-center gap-2 px-2.5 py-3 rounded-xl text-[13px] text-[#081849] transition-colors ${
                      isActive
                        ? "bg-[#ECDFD2] border-l-4 border-[#213885] font-semibold"
                        : item.path
                          ? "hover:bg-[#ECDFD2]"
                          : "cursor-default"
                    }`}
                  >
                    <Icon name={item.icon} className="w-5 h-5 shrink-0 text-[#5F3475]" />
                    <span className="flex-1">{hi ? item.hi : item.en}</span>
                    {!item.path && (
                      <span className="text-[10px] font-semibold rounded-full bg-[#F3EDF5] text-[#5F3475] px-1.5 py-0.5">
                        {hi ? "जल्द" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {name && (
            <div className="p-4 border-t border-[#E4DFE8]">
              <div className="flex items-center gap-3 rounded-xl border border-[#E4DFE8] bg-[#F7F5FA] p-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-[#081849]" title={name}>
                    {name}
                  </p>
                  <p className="text-xs text-[#5B5876]">
                    {hi ? "शिक्षक खाता" : "Teacher account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={hi ? "लॉगआउट" : "Logout"}
                  aria-label={hi ? "लॉगआउट" : "Logout"}
                  className="shrink-0 rounded-lg p-2 text-[#5F3475] hover:bg-[#ECDFD2] transition-colors"
                >
                  <Icon name="logout" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT */}

        <div className="flex-1 lg:ml-64 min-w-0">
          <header className="bg-white border-b border-[#E4DFE8] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <p className="text-xs text-[#5B5876] lg:hidden">TEACHER GROWTH HUB</p>
                <h2 className="font-semibold text-lg text-[#081849]">{title}</h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-3 rounded-xl bg-[#ECDFD2]/60 border border-[#ECDFD2] px-3 py-2">
                  <Icon name="sparkles" className="w-5 h-5 shrink-0 text-[#893172]" />
                  <div>
                    <p className="text-xs font-semibold text-[#081849]">
                      {hi ? "सीखते रहें!" : "Keep Growing!"}
                    </p>
                    <p className="text-xs text-[#5B5876]">
                      {hi
                        ? "हर दिन एक नया शिक्षण विचार खोजें।"
                        : "Discover one new teaching idea every day."}
                    </p>
                  </div>
                </div>

                {activePath === "/" && (
                  <button
                    type="button"
                    onClick={onToggleLanguage}
                    className="border border-[#D5CDE0] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-[#081849] hover:bg-[#E4D3C4]"
                  >
                    {hi ? "English" : "हिन्दी"}
                  </button>
                )}

                {/* On phones the side menu is hidden, so Logout stays here */}
                {name && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lg:hidden text-sm text-[#081849] hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
                  >
                    {hi ? "लॉगआउट" : "Logout"}
                  </button>
                )}
              </div>
            </div>

            {/* Menu for phones and tablets, where the sidebar is hidden */}
            <nav className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
              {navItems
                .filter((item) => item.path)
                .map((item) => (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => router.push(item.path!)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#E4DFE8] ${
                      item.path === activePath ? "bg-[#ECDFD2] font-semibold" : "bg-white"
                    }`}
                  >
                    {hi ? item.hi : item.en}
                  </button>
                ))}
            </nav>
          </header>

          <div className="p-5 md:p-8 max-w-7xl mx-auto">
            {children}

            <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
              © Teacher Growth Hub | Learn. Apply. Explore. Grow.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---------- Page banner ---------- */

type BannerProps = {
  eyebrow: string;
  title: string;
  text: string;
  meta?: string[];
};

function PageBanner({ eyebrow, title, text, meta }: BannerProps) {
  return (
    <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#213885] via-[#5F3475] to-[#893172] shadow-sm relative overflow-hidden text-white">
      <div className="relative z-10 max-w-2xl">
        <p className="text-white/80 text-sm font-semibold mb-3">{eyebrow}</p>

        <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">{title}</h1>

        <p className="text-white/90 text-sm md:text-base leading-relaxed">{text}</p>

        {meta && (
          <div className="flex flex-wrap gap-6 mt-5 text-white text-sm">
            {meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        )}
      </div>

      <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full border border-white/15 hidden sm:block" />
      <div className="absolute right-16 -bottom-24 w-56 h-56 rounded-full bg-white/5 hidden sm:block" />
    </section>
  );
}

/* ---------- Icons ---------- */

const iconPaths = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  book: "M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2V5zm0 15a2 2 0 002 2h13v-4",
  sparkles: "M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6zM19 16v5M16.5 18.5h5",
  video: "M4 6h11v12H4zM15 10l6-3v10l-6-3",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7",
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z",
  growth: "M3 17l6-6 4 4 8-8M15 7h6v6",
  lesson: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  worksheet: "M9 4H6v17h12V4h-3M9 3h6v3H9zM9 12l2 2 4-4",
  chat: "M4 5h16v11H9l-5 4z",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z",
  monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
  play: "M8 5l11 7-11 7z",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
};

function Icon({ name, className = "w-5 h-5" }: { name: keyof typeof iconPaths; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}