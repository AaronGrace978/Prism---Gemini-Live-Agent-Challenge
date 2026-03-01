"""Available Gemini models for PRISM agent."""

AVAILABLE_MODELS = [
    {
        "id": "gemini-2.5-flash-native-audio-preview-12-2025",
        "name": "Gemini 2.5 Flash — Native Audio",
        "description": "Low-latency voice agent with native audio reasoning, multilingual support, and emotional tone recognition",
        "category": "live",
        "supports_audio": True,
        "supports_video": True,
        "recommended": True,
    },
    {
        "id": "gemini-2.5-flash",
        "name": "Gemini 2.5 Flash",
        "description": "Best price-performance for low-latency multimodal tasks",
        "category": "general",
        "supports_audio": False,
        "supports_video": True,
        "recommended": False,
    },
    {
        "id": "gemini-2.5-pro",
        "name": "Gemini 2.5 Pro",
        "description": "Most capable model for complex reasoning and analysis",
        "category": "general",
        "supports_audio": False,
        "supports_video": True,
        "recommended": False,
    },
    {
        "id": "gemini-3-flash-preview",
        "name": "Gemini 3 Flash (Preview)",
        "description": "Latest generation — frontier-class performance at lower cost",
        "category": "general",
        "supports_audio": False,
        "supports_video": True,
        "recommended": False,
    },
]

DEFAULT_MODEL = "gemini-2.5-flash-native-audio-preview-12-2025"
