import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from aiogram import Bot, Dispatcher
from aiogram.filters import CommandStart
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo
)

from app.config import (
    BOT_TOKEN,
    WEBAPP_URL,
    MONETAG_SDK_URL,
    MONETAG_ZONE_ID,
    ADSGRAM_BLOCK_ID
)

logging.basicConfig(level=logging.INFO)

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"

bot = Bot(token=BOT_TOKEN) if BOT_TOKEN else None
dp = Dispatcher()

polling_task = None


@dp.message(CommandStart())
async def start_handler(message: Message):

    if not WEBAPP_URL:
        await message.answer("Mini App is not configured yet.")
        return

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🚀 Open AdX Money",
                    web_app=WebAppInfo(url=WEBAPP_URL)
                )
            ]
        ]
    )

    await message.answer(
        "🔥 Welcome to AdX Money!\n\n"
        "Choose your advertising network.\n\n"
        "🟢 Monetag Ads\n"
        "🔵 AdsGram Ads",
        reply_markup=keyboard
    )


@asynccontextmanager
async def lifespan(app: FastAPI):

    global polling_task

    if bot:
        polling_task = asyncio.create_task(
            dp.start_polling(bot)
        )

    yield

    if polling_task:
        polling_task.cancel()

        with suppress(asyncio.CancelledError):
            await polling_task

    if bot:
        await bot.session.close()


app = FastAPI(
    title="AdX Money Bot",
    lifespan=lifespan
)

app.mount(
    "/static",
    StaticFiles(directory=WEB_DIR),
    name="static"
)


@app.get("/")
async def home():

    return FileResponse(
        WEB_DIR / "index.html"
    )


@app.get("/health")
async def health():

    return {
        "status": "ok",
        "bot": "adxmoneybot"
    }


@app.get("/config")
async def config():

    return {
        "monetagSdkUrl": MONETAG_SDK_URL,
        "monetagZoneId": MONETAG_ZONE_ID,
        "adsgramBlockId": ADSGRAM_BLOCK_ID
    }
