from agent import run_teacher_agent, classify_with_ollama

teacher_profile = {
    "full_name": "Test Teacher",
    "state": "Madhya Pradesh",
    "experience": "5 years",
    "school_type": "Government",
    "classes_taught": ["6-8"],
    "subjects": ["Mathematics"],
    "interests": ["Activity-based learning", "Creative teaching"],
    "challenges": ["Large classrooms", "Student engagement"],
    "preferred_language": "Hindi"
}

result = run_teacher_agent(
    message="कक्षा 6 के विद्यार्थियों को भिन्न पढ़ाने के लिए 40 मिनट की एक गतिविधि-आधारित पाठ योजना बनाइए।",
    teacher_profile=teacher_profile,
    generate_fn=lambda prompt, **kwargs: __import__("main").ask_ai(
    [{"role": "user", "content": prompt}],
    max_tokens=kwargs.get("max_tokens", 1200)
)
)

print("\n========== TEACHER GROWTH AI ==========")
print("\nIntent:", result["intent"])
print("Knowledge sources used:", result["knowledge_sources_used"])
print("\nTask plan:")
print(result["task_plan"])
print("\nAI RESPONSE:")
print(result["response"])
print("\nQUALITY WARNINGS:")
if result["quality_warnings"]:
    for warning in result["quality_warnings"]:
        print("-", warning)
else:
    print("No structural issues detected.")