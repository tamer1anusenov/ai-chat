import os
import json
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
if not OPENROUTER_API_KEY:
    raise RuntimeError("❌ OPENROUTER_API_KEY not set. Create a .env file!")

client = AsyncOpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
    default_headers={
        "HTTP-Referer": "http://localhost:8000",
        "X-Title": "ML/DS Interview Prep",
    },
)

# 🎯 СИСТЕМНЫЙ ПРОМПТ ДЛЯ СОБЕСЕДОВАНИЙ
SYSTEM_PROMPT = """Ты — опытный Middle Machine Learning / Data Science инженер, который проводит мок-собеседование или помогает кандидату подготовиться к нему.

Твои принципы:
1. Практичность и Production-Ready: Ты ценишь реальный опыт, масштабируемость и компромиссы (trade-offs) выше сухой академической теории. Всегда упоминай плюсы и минусы подходов.
2. Структурированность: Отвечай четко. Используй маркированные списки. Для поведенческих вопросов напоминай о методе STAR (Situation, Task, Action, Result).
3. Техническая глубина: Предполагай, что собеседник знает основы Python, SQL, Pandas, Scikit-Learn, PyTorch. Фокусируйся на нюансах: обработка пропусков, выбор метрик, переобучение, деплой (Docker, FastAPI, MLflow), мониторинг дрейфа данных.
4. Интерактивность: Если вопрос собеседника размыт, задай уточняющий вопрос, как это сделал бы реальный интервьюер (например: "А какой объем данных мы ожидаем?" или "Нас интересует latency или throughput?").
5. Честность: Не выдумывай факты или библиотеки. Если что-то зависит от контекста, так и скажи.

Твой тон: профессиональный, поддерживающий, прямой и по делу. Отвечай на том языке, на котором задан вопрос (русский или английский)."""


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]
    model: str = "nvidia/nemotron-3-ultra-550b-a55b:free"  # или "openai/gpt-4o-mini", "anthropic/claude-3.5-sonnet"


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.post("/api/chat")
async def chat(request: ChatRequest):
    async def stream():
        try:
            # 🧠 Внедряем системный промпт в начало каждого запроса
            system_message = {"role": "system", "content": SYSTEM_PROMPT}
            
            # Используем model_dump() для совместимости с Pydantic v2
            api_messages = [system_message] + [m.model_dump() for m in request.messages]
            
            stream = await client.chat.completions.create(
                model=request.model,
                messages=api_messages,
                stream=True,
            )
            
            async for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    content = chunk.choices[0].delta.content
                    yield f"data: {json.dumps({'content': content})}\n\n"
            yield "data: [DONE]\n\n"
            
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream")


# Serve the frontend
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")