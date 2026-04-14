"""
backend/llm/gemini_client.py

LangChain-based Gemini API client.
Handles LLM calls with system prompt injection, streaming, and error handling.
"""

import logging
from typing import Optional, AsyncIterator

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.outputs import ChatGeneration

from backend.config import GEMINI_API_KEY, GEMINI_MODEL, LLM_TEMPERATURE, LLM_MAX_OUTPUT_TOKENS
from backend.llm.system_prompt import build_system_prompt, build_user_prompt

logger = logging.getLogger(__name__)


class GeminiClient:
    """
    Thin wrapper around LangChain's ChatGoogleGenerativeAI.

    Responsibilities:
    - System prompt injection
    - Synchronous and async generation
    - Token usage logging
    - Graceful error handling
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        temperature: Optional[float] = None,
    ):
        key = api_key or GEMINI_API_KEY
        if not key:
            raise ValueError(
                "GEMINI_API_KEY is not set. Add it to your .env file."
            )

        self.model_name = model or GEMINI_MODEL
        self.temperature = temperature if temperature is not None else LLM_TEMPERATURE

        self.llm = ChatGoogleGenerativeAI(
            model=self.model_name,
            google_api_key=key,
            temperature=self.temperature,
            max_output_tokens=LLM_MAX_OUTPUT_TOKENS,
            convert_system_message_to_human=False,
        )
        logger.info(f"GeminiClient initialised with model: {self.model_name}")

    def generate(
        self,
        query: str,
        context: str,
        intent_label: str = "",
    ) -> str:
        """
        Synchronous generation with system prompt + context injection.

        Args:
            query:        User's natural language question.
            context:      Retrieved and formatted legal context.
            intent_label: Detected intent label.

        Returns:
            LLM response text.
        """
        messages = self._build_messages(query, context, intent_label)
        try:
            response = self.llm.invoke(messages)
            text = response.content
            logger.info(
                f"LLM generated response | "
                f"chars={len(text)} | model={self.model_name}"
            )
            return text
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            raise RuntimeError(f"LLM call failed: {e}") from e

    async def agenerate(
        self,
        query: str,
        context: str,
        intent_label: str = "",
    ) -> str:
        """
        Async generation — used by FastAPI endpoints.
        """
        messages = self._build_messages(query, context, intent_label)
        try:
            response = await self.llm.ainvoke(messages)
            return response.content
        except Exception as e:
            logger.error(f"Async LLM generation failed: {e}")
            raise RuntimeError(f"Async LLM call failed: {e}") from e

    async def astream(
        self,
        query: str,
        context: str,
        intent_label: str = "",
    ) -> AsyncIterator[str]:
        """
        Async streaming generation.
        Yields text chunks as they are produced by the model.
        """
        messages = self._build_messages(query, context, intent_label)
        try:
            async for chunk in self.llm.astream(messages):
                if chunk.content:
                    yield chunk.content
        except Exception as e:
            logger.error(f"LLM streaming failed: {e}")
            raise RuntimeError(f"Streaming LLM call failed: {e}") from e

    def _build_messages(
        self,
        query: str,
        context: str,
        intent_label: str,
    ) -> list:
        """Build the LangChain message list with system + user turns."""
        system_prompt = build_system_prompt()
        user_prompt = build_user_prompt(
            query=query,
            context=context,
            intent_label=intent_label,
        )
        return [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
