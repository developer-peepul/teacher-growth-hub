
import logging
import re

logger = logging.getLogger("teacher_growth_agent")


ALLOWED_INTENTS = {
    "lesson_plan",
    "worksheet",
    "assessment",
    "concept_explanation",
    "teaching_strategy",
    "summarisation",
    "knowledge_search",
    "general_chat",
}


def classify_intent(message: str) -> dict:
    text = message.lower()

    intent_keywords = {
        "lesson_plan": [
            "lesson plan", "पाठ योजना", "पाठ योजना बनाएं"
        ],
        "worksheet": [
            "worksheet", "कार्यपत्रक"
        ],
        "assessment": [
            "quiz", "test", "assessment", "प्रश्न पत्र",
            "मूल्यांकन", "प्रश्नपत्र"
        ],
        "concept_explanation": [
            "explain", "समझाइए", "समझाओ", "what is"
        ],
        "teaching_strategy": [
            "teaching strategy", "classroom management",
            "शिक्षण रणनीति", "कक्षा प्रबंधन"
        ],
        "summarisation": [
            "summarise", "summarize", "summary", "सारांश"
        ],
        "knowledge_search": [
            "find resources", "reference material",
            "संसाधन खोजें"
        ],
    }

    for intent, keywords in intent_keywords.items():
        if any(keyword in text for keyword in keywords):
            return {
                "intent": intent,
                "needs_knowledge": True
            }

    return {
        "intent": "general_chat",
        "needs_knowledge": False
    }


def build_teacher_context(profile: dict) -> str:
    """
    Converts the teacher's registration profile and evolving
    learning insights into context for the AI agent.
    """

    fields = {
        "Name": "full_name",
        "State": "state",
        "Teaching experience": "experience",
        "School type": "school_type",
        "Classes taught": "classes_taught",
        "Subjects taught": "subjects",
        "Learning interests": "interests",
        "Classroom challenges": "challenges",
        "Preferred language": "preferred_language",
    }

    context_lines = []

    # 1. Static teacher registration profile
    for label, key in fields.items():
        value = profile.get(key)

        if value:
            if isinstance(value, list):
                value = ", ".join(str(item) for item in value)

            context_lines.append(f"{label}: {value}")

    # 2. Evolving AI-inferred learning insights
    insights = profile.get("learning_insights") or {}

    if isinstance(insights, dict) and insights:
        context_lines.append(
            "\nEVOLVING TEACHER LEARNING INSIGHTS:"
        )

        insight_fields = {
            "Observed strengths": "strengths",
            "Recurring classroom challenges": "classroom_challenges",
            "Learning interests": "learning_interests",
            "Learning needs": "learning_needs",
            "Preferred teaching strategies": "preferred_strategies",
        }

        for label, key in insight_fields.items():
            value = insights.get(key)

            if isinstance(value, list) and value:
                context_lines.append(
                    f"{label}: {', '.join(str(item) for item in value)}"
                )

        overall_insight = insights.get("overall_insight")

        if overall_insight:
            context_lines.append(
                f"Overall learning insight: {overall_insight}"
            )

    if not context_lines:
        return "No teacher profile information is available."

    return "\n".join(context_lines)


def retrieve_educational_knowledge(
    query: str,
    subject: str | None = None,
    class_level: str | None = None,
    language: str | None = None,
    match_count: int = 5,
) -> list:

    from main import search_knowledge

    try:
        # First attempt: exact metadata match
        results = search_knowledge(
            query=query,
            match_count=match_count,
            subject=subject,
            class_level=class_level,
            language=language,
        )

        # Second attempt: retain class filter,
        # relax subject and language filters.
        if not results and class_level:
            logger.info(
                "Retrying retrieval with class filter only."
            )

            results = search_knowledge(
                query=query,
                match_count=match_count,
                subject=None,
                class_level=class_level,
                language=None,
            )

        for index, item in enumerate(results or [], start=1):
            print(
                f"\n========== KNOWLEDGE SOURCE {index} =========="
            )
            print("TITLE:", item.get("title", "Untitled"))
            print("CONTENT:", item.get("content", "")[:1500])

        return results or []

    except Exception:
        logger.exception(
            "Educational knowledge retrieval failed"
        )
        return []


def create_task_plan(
    intent: str,
    needs_knowledge: bool,
    teacher_profile: dict,
) -> dict:

    task_requirements = {
        "lesson_plan": {
            "output_type": "structured_lesson_plan",
            "quality_checks": [
                "required_sections",
                "duration",
                "learning_objectives",
                "activity_alignment",
            ],
        },
        "worksheet": {
            "output_type": "student_worksheet",
            "quality_checks": [
                "question_count",
                "age_appropriateness",
                "answer_key",
            ],
        },
        "assessment": {
            "output_type": "student_assessment",
            "quality_checks": [
                "marks_total",
                "question_count",
                "answer_key",
            ],
        },
        "concept_explanation": {
            "output_type": "concept_explanation",
            "quality_checks": [
                "concept_accuracy",
                "simple_language",
                "examples",
            ],
        },
        "teaching_strategy": {
            "output_type": "classroom_strategies",
            "quality_checks": [
                "practicality",
                "classroom_relevance",
            ],
        },
        "summarisation": {
            "output_type": "summary",
            "quality_checks": [
                "source_fidelity",
                "key_points",
            ],
        },
        "knowledge_search": {
            "output_type": "educational_resources",
            "quality_checks": [
                "source_relevance",
                "source_accuracy",
            ],
        },
        "general_chat": {
            "output_type": "direct_response",
            "quality_checks": [],
        },
    }

    requirements = task_requirements.get(
        intent,
        task_requirements["general_chat"],
    )

    steps = []

    if teacher_profile:
        steps.append("load_teacher_context")

    if needs_knowledge:
        steps.append("retrieve_educational_knowledge")

    steps.extend([
        "generate_task_specific_response",
        "run_python_quality_checks",
        "return_final_response",
    ])

    return {
        "intent": intent,
        "use_teacher_context": bool(teacher_profile),
        "retrieve_knowledge": needs_knowledge,
        "output_type": requirements["output_type"],
        "quality_checks": requirements["quality_checks"],
        "steps": steps,
    }


def generate_teacher_response(
    message: str,
    teacher_context: str,
    retrieved_knowledge: list,
    generate_fn,
    intent: str,
    preferred_language: str,
) -> str:

    knowledge_text = "\n\n".join(
        item.get("content", "")
        for item in retrieved_knowledge
        if item.get("content")
    )

    if not knowledge_text:
        knowledge_text = (
            "No specific reference material was retrieved."
        )

    system = """
You are Teacher Growth AI, an expert educational assistant
for Indian school teachers.

LANGUAGE QUALITY:
- Always respond in the teacher's preferred language.
- For Hindi, write in natural, standard, grammatically correct Hindi.
- Never translate English phrases word by word.
- Use these standard terms:
  Fraction = भिन्न
  Numerator = अंश
  Denominator = हर
  Learning objectives = अधिगम उद्देश्य
  Teaching materials = शिक्षण सामग्री
  Assessment = मूल्यांकन
  Homework = गृहकार्य

EDUCATIONAL QUALITY:
- Use mathematically and factually correct examples.
- Ensure every activity actually teaches the requested concept.
- Use simple, low-cost materials available in Indian schools.
- Never invent nonsensical objects or materials.
- Check that the duration of all activities adds up to
  the total lesson duration.
- Ensure assessment questions test the stated objectives.

PERSONALISATION:
- Consider the teacher's class, subject, experience,
  school type and classroom challenges.
- Use relevant evolving learning insights, including
  observed strengths, learning needs and preferred strategies.
- Treat AI-inferred insights as evolving observations,
  not permanent labels or confirmed facts.
- Do not assume every insight applies to every request.
- Always prioritise the teacher's current request.
- Use insights to make examples, activities and
  recommendations more relevant to the teacher's classroom.
- Do not mention the internal learning profile unless asked.

REFERENCE MATERIAL:
- Use retrieved material only when relevant.
- Never claim unsupported information comes from a source.

Return only the final answer.
"""

    prompt = f"""
    /no_think

    You are Teacher Growth AI, helping an Indian school teacher.

    LANGUAGE REQUIREMENT:
    Read the preferred language from the teacher profile.

    Preferred language: {preferred_language}

    - The complete response must use the preferred language.
    - If the preferred language is Hindi, write the headings,
      explanations, activities and questions in Hindi.
    - Keep standard mathematical symbols and numerals where useful.
    - Do not mix English sentences into a Hindi response.
    - Do not produce literal or awkward translations.
    - Before completing the response, check that the language
      is natural and grammatically correct.

    TEACHER CONTEXT:
    {teacher_context}

    REFERENCE MATERIAL:
    {knowledge_text}

    REQUEST TYPE:
    {intent}

    TEACHER REQUEST:
    {message}

    RESPONSE RULES:
    - Answer the teacher's actual request.
    - Be accurate. Check mathematical examples before presenting them.
    - Use only materials that are realistic and relevant to the topic.
    - Do not invent teacher details or reference sources.
    - Avoid repetition and unnecessary introductions.
    - Do not include internal reasoning or planning.

    PERSONALISATION RULES:
    - Use the teacher context when relevant to the request.
    - Consider both the registration profile and evolving learning insights.
    - Use relevant strengths and preferred strategies to make
      recommendations practical.
    - Address relevant classroom challenges without assuming
      that every challenge applies to every situation.
    - Do not treat inferred insights as fixed facts.
    - The teacher's current request always takes priority.

    TASK-SPECIFIC INSTRUCTIONS:

    If REQUEST TYPE is lesson_plan:
    - Use a clear lesson-plan format.
    - Include title, class, subject and duration.
    - Include no more than 3 learning objectives.
    - Include 3–5 relevant teaching materials.
    - Include a timed teaching process.
    - Include 2 assessment questions.
    - Include 1 practical homework task.
    - Keep the response within approximately 400 words.

    If REQUEST TYPE is worksheet:
    - Create age-appropriate questions.
    - Include a mix of question types.
    - Provide an answer key separately.

    If REQUEST TYPE is assessment:
    - Create questions appropriate to the class and subject.
    - Include marks and an answer key.

    If REQUEST TYPE is concept_explanation:
    - Explain the concept in simple language.
    - Use one accurate everyday example.
    - Break difficult ideas into small steps.

    If REQUEST TYPE is teaching_strategy:
    - Suggest practical classroom strategies.
    - Consider the teacher's classroom challenges.
    - Explain how to implement each strategy.

    If REQUEST TYPE is summarisation:
    - Summarise only the supplied content.
    - Do not invent missing information.

    If REQUEST TYPE is knowledge_search:
    - Present relevant retrieved resources.
    - Clearly identify when no suitable resource is available.

    For general_chat:
    - Give a direct, concise and helpful answer.

    Always complete the requested task.
    Do not add unrelated sections.
    """

    return generate_fn(
        prompt,
        system=system,
        max_tokens=1200
    )


def validate_lesson_plan(response: str) -> list[str]:
    warnings = []

    # Flexible Hindi section headings
    sections = {
        "learning_objectives": [
            "अधिगम उद्देश्य",
            "सीखने के उद्देश्य",
            "सीखने के लक्ष्य",
            "उद्देश्य",
        ],
        "teaching_materials": [
            "शिक्षण सामग्री",
            "सामग्री",
        ],
        "assessment": [
            "मूल्यांकन",
            "आकलन",
        ],
        "homework": [
            "गृहकार्य",
            "होमवर्क",
            "homework",
            "home assignment",
        ],
    }

    for section, alternatives in sections.items():
        if not any(term in response for term in alternatives):
            warnings.append(
                f"Missing section: {section}"
            )

    # Extract lesson duration
    duration_match = re.search(
        r"\*{0,2}(?:समयावधि|अवधि|समय|duration|time)"
        r"\*{0,2}\s*[:：]?\*{0,2}\s*"
        r"(\d+)\s*(?:मिनट|मिनिट|minutes?|mins?)",
        response,
        re.IGNORECASE
    )

    # Extract activity time ranges
    time_ranges = re.findall(
        r"(\d+)\s*[-–—]\s*(\d+)\s*(?:मिनट|मिन)?",
        response
    )

    if duration_match:
        expected = int(duration_match.group(1))

        if time_ranges:
            total = sum(
                int(end) - int(start)
                for start, end in time_ranges
                if int(end) > int(start)
            )

            if total != expected:
                warnings.append(
                    f"Activity duration is {total} minutes; "
                    f"expected {expected} minutes."
                )
        else:
            warnings.append(
                "Could not verify activity timings."
            )
    else:
        warnings.append(
            "Lesson duration not found."
        )

    # Basic assessment completeness check
    if any(
        term in response
        for term in ["मूल्यांकन", "आकलन"]
    ):
        assessment_text = response.split("गृहकार्य")[0]

        if len(assessment_text) < 100:
            warnings.append(
                "Assessment content may be incomplete."
            )

    return warnings


def run_teacher_agent(
    message: str,
    teacher_profile: dict,
    generate_fn,
) -> dict:
    """
    Main orchestrator for Teacher Growth AI.
    Coordinates all agent components.
    """

    # 1. Understand the teacher's request
    classification = classify_intent(message)

    intent = classification["intent"]
    needs_knowledge = classification["needs_knowledge"]

    # 2. Prepare teacher context
    teacher_context = build_teacher_context(teacher_profile)

    # 3. Create task plan
    task_plan = create_task_plan(
        intent=intent,
        needs_knowledge=needs_knowledge,
        teacher_profile=teacher_profile,
    )

    # 4. Retrieve educational knowledge when needed
    knowledge = []

    if task_plan["retrieve_knowledge"]:
        knowledge = retrieve_educational_knowledge(
            query=message,
            subject=teacher_profile.get("subjects", [None])[0]
            if isinstance(
                teacher_profile.get("subjects"), list
            )
            else teacher_profile.get("subjects"),
            class_level=teacher_profile.get(
                "classes_taught", [None]
            )[0]
            if isinstance(
                teacher_profile.get("classes_taught"), list
            )
            else teacher_profile.get("classes_taught"),
            language=teacher_profile.get(
                "preferred_language"
            ),
        )

    # 5. Generate the final response
    response = generate_teacher_response(
        message=message,
        teacher_context=teacher_context,
        retrieved_knowledge=knowledge,
        generate_fn=generate_fn,
        intent=intent,
        preferred_language=teacher_profile.get(
            "preferred_language", "Hindi"
        ),
    )

    # 6. Run quality checks
    quality_warnings = []

    if intent == "lesson_plan":
        quality_warnings = validate_lesson_plan(response)

    return {
        "intent": intent,
        "task_plan": task_plan,
        "knowledge_sources_used": len(knowledge),
        "quality_warnings": quality_warnings,
        "response": response,
    }
