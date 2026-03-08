from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
import string
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from jose import jwt, JWTError
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

SECRET_KEY = os.environ.get('JWT_SECRET', 'manguram-halwai-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 72

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

otp_store = {}

# ---- Models ----
class SendOTPRequest(BaseModel):
    phone: str

class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str
    name: Optional[str] = None

class ProfileCompleteRequest(BaseModel):
    email: Optional[str] = ""
    address: Optional[str] = ""
    city: Optional[str] = ""
    pincode: Optional[str] = ""
    dob: Optional[str] = ""
    avatar: Optional[str] = ""

class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    pincode: Optional[str] = None
    dob: Optional[str] = None
    avatar: Optional[str] = None

class RedeemCouponRequest(BaseModel):
    coupon_code: str

class WithdrawRequest(BaseModel):
    amount: float
    payout_method_id: str

class PayoutMethodRequest(BaseModel):
    type: str
    bank_name: Optional[str] = None
    account_holder: Optional[str] = None
    account_number: Optional[str] = None
    ifsc: Optional[str] = None
    upi_id: Optional[str] = None

class PayoutMethodUpdateRequest(BaseModel):
    bank_name: Optional[str] = None
    account_holder: Optional[str] = None
    account_number: Optional[str] = None
    ifsc: Optional[str] = None
    upi_id: Optional[str] = None

class SendNotificationRequest(BaseModel):
    title: str
    description: str
    target: str = "all"  # "all", "user_id", or comma-separated user_ids
    notification_type: str = "general"  # "coupon", "withdrawal", "offer", "general"

# ---- Helpers ----
def create_token(user_id: str, phone: str):
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    payload = {"sub": user_id, "phone": phone, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def generate_otp():
    return ''.join(random.choices(string.digits, k=6))

def generate_coupon_reward():
    return random.choice([10, 20, 25, 50, 100])

# ---- Auth Routes ----
@api_router.post("/auth/send-otp")
async def send_otp(req: SendOTPRequest):
    if not req.phone or len(req.phone) < 10:
        raise HTTPException(status_code=400, detail="Invalid phone number")
    otp = generate_otp()
    otp_store[req.phone] = {"otp": otp, "expires": datetime.now(timezone.utc) + timedelta(minutes=5)}
    logger.info(f"OTP for {req.phone}: {otp}")
    return {"message": "OTP sent successfully", "otp_for_testing": otp}

@api_router.post("/auth/verify-otp")
async def verify_otp(req: VerifyOTPRequest):
    stored = otp_store.get(req.phone)
    if not stored:
        raise HTTPException(status_code=400, detail="OTP not found. Please request a new OTP.")
    if stored["expires"] < datetime.now(timezone.utc):
        del otp_store[req.phone]
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new OTP.")
    if stored["otp"] != req.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    del otp_store[req.phone]

    user = await db.users.find_one({"phone": req.phone}, {"_id": 0})
    is_new = False
    if not user:
        is_new = True
        user_id = str(uuid.uuid4())
        user = {
            "user_id": user_id,
            "phone": req.phone,
            "name": req.name or "Manguram User",
            "email": "",
            "avatar": "",
            "address": "",
            "city": "",
            "pincode": "",
            "dob": "",
            "profile_completed": False,
            "membership": "Standard Member",
            "member_since": datetime.now(timezone.utc).strftime("%b %Y"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(user)
        user.pop("_id", None)
        wallet = {
            "user_id": user_id,
            "balance": 0.0,
            "lifetime_earnings": 0.0,
        }
        await db.wallets.insert_one(wallet)
    
    token = create_token(user["user_id"], req.phone)
    return {"token": token, "user": {k: v for k, v in user.items() if k != "_id"}, "is_new_user": is_new}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return user

# ---- Profile Routes ----
@api_router.post("/profile/complete")
async def complete_profile(req: ProfileCompleteRequest, user=Depends(get_current_user)):
    update = {"profile_completed": True}
    if req.email: update["email"] = req.email
    if req.address: update["address"] = req.address
    if req.city: update["city"] = req.city
    if req.pincode: update["pincode"] = req.pincode
    if req.dob: update["dob"] = req.dob
    if req.avatar: update["avatar"] = req.avatar
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": update})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return updated

@api_router.post("/profile/update")
async def update_profile(req: ProfileUpdateRequest, user=Depends(get_current_user)):
    update = {}
    for field in ["name", "email", "address", "city", "pincode", "dob", "avatar"]:
        val = getattr(req, field, None)
        if val is not None:
            update[field] = val
    if update:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": update})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return updated

# ---- Wallet Routes ----
@api_router.get("/wallet")
async def get_wallet(user=Depends(get_current_user)):
    wallet = await db.wallets.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not wallet:
        wallet = {"user_id": user["user_id"], "balance": 0.0, "lifetime_earnings": 0.0}
    return wallet

@api_router.get("/wallet/transactions")
async def get_transactions(user=Depends(get_current_user), type: Optional[str] = None):
    query = {"user_id": user["user_id"]}
    if type and type != "all":
        query["type"] = type
    txns = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(100)
    return txns

@api_router.post("/wallet/withdraw")
async def withdraw(req: WithdrawRequest, user=Depends(get_current_user)):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    payout = await db.payout_methods.find_one({"user_id": user["user_id"], "method_id": req.payout_method_id}, {"_id": 0})
    if not payout:
        raise HTTPException(status_code=400, detail="Payout method not found")
    wallet = await db.wallets.find_one({"user_id": user["user_id"]})
    if not wallet or wallet["balance"] < req.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    new_balance = wallet["balance"] - req.amount
    await db.wallets.update_one({"user_id": user["user_id"]}, {"$set": {"balance": new_balance}})
    txn_id = f"WDR{random.randint(100000000, 999999999)}"
    txn = {
        "txn_id": txn_id, "user_id": user["user_id"], "type": "withdrawal",
        "amount": req.amount, "status": "processing",
        "title": f"Withdrawal to {payout.get('bank_name') or payout.get('upi_id', 'Account')}",
        "date": datetime.now(timezone.utc).isoformat(),
    }
    await db.transactions.insert_one(txn)
    txn.pop("_id", None)
    # Create notification
    await _create_notification(user["user_id"], "Withdrawal Initiated",
        f"₹{req.amount} withdrawal is being processed.", "withdrawal")
    return {"status": "success", "transaction_id": txn_id, "new_balance": new_balance, "transaction": txn}

# ---- Payout Methods ----
@api_router.get("/wallet/payout-methods")
async def get_payout_methods(user=Depends(get_current_user)):
    methods = await db.payout_methods.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(20)
    return methods

@api_router.post("/wallet/payout-methods")
async def add_payout_method(req: PayoutMethodRequest, user=Depends(get_current_user)):
    method_id = str(uuid.uuid4())[:8]
    method = {
        "method_id": method_id, "user_id": user["user_id"], "type": req.type,
        "bank_name": req.bank_name or "", "account_holder": req.account_holder or "",
        "account_number": req.account_number or "", "ifsc": req.ifsc or "",
        "upi_id": req.upi_id or "", "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.payout_methods.insert_one(method)
    method.pop("_id", None)
    return method

@api_router.put("/wallet/payout-methods/{method_id}")
async def update_payout_method(method_id: str, req: PayoutMethodUpdateRequest, user=Depends(get_current_user)):
    update = {}
    for field in ["bank_name", "account_holder", "account_number", "ifsc", "upi_id"]:
        val = getattr(req, field, None)
        if val is not None:
            update[field] = val
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.payout_methods.update_one(
        {"user_id": user["user_id"], "method_id": method_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Method not found")
    updated = await db.payout_methods.find_one({"user_id": user["user_id"], "method_id": method_id}, {"_id": 0})
    return updated

@api_router.delete("/wallet/payout-methods/{method_id}")
async def delete_payout_method(method_id: str, user=Depends(get_current_user)):
    result = await db.payout_methods.delete_one({"user_id": user["user_id"], "method_id": method_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Method not found")
    return {"message": "Deleted"}

# ---- Coupon Routes ----
@api_router.post("/coupons/redeem")
async def redeem_coupon(req: RedeemCouponRequest, user=Depends(get_current_user)):
    code = req.coupon_code.strip().upper()
    if len(code) != 6 or not code.isalnum():
        raise HTTPException(status_code=400, detail="Invalid coupon code. Must be 6 alphanumeric characters.")
    existing = await db.redeemed_coupons.find_one({"coupon_code": code})
    if existing:
        raise HTTPException(status_code=400, detail="This coupon has already been redeemed.")
    reward_amount = generate_coupon_reward()
    await db.redeemed_coupons.insert_one({
        "coupon_code": code, "user_id": user["user_id"],
        "reward_amount": reward_amount, "redeemed_at": datetime.now(timezone.utc).isoformat(),
    })
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {"balance": reward_amount, "lifetime_earnings": reward_amount}}
    )
    txn_id = f"RDM{random.randint(100000000, 999999999)}"
    txn = {
        "txn_id": txn_id, "user_id": user["user_id"], "type": "redeem",
        "amount": reward_amount, "status": "success",
        "title": f"Coupon {code} Redeemed", "date": datetime.now(timezone.utc).isoformat(),
    }
    await db.transactions.insert_one(txn)
    txn.pop("_id", None)
    # Create notification
    await _create_notification(user["user_id"], "Coupon Redeemed!",
        f"₹{reward_amount} has been added to your wallet from coupon {code}.", "coupon")
    wallet = await db.wallets.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return {"status": "success", "reward_amount": reward_amount, "transaction": txn, "wallet": wallet}

# ---- Notifications ----
async def _create_notification(user_id: str, title: str, description: str, ntype: str):
    notif = {
        "notification_id": str(uuid.uuid4())[:12],
        "user_id": user_id,
        "title": title,
        "description": description,
        "type": ntype,
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.notifications.insert_one(notif)

@api_router.get("/notifications")
async def get_notifications(user=Depends(get_current_user)):
    notifs = await db.notifications.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    unread_count = await db.notifications.count_documents({"user_id": user["user_id"], "read": False})
    return {"notifications": notifs, "unread_count": unread_count}

@api_router.post("/notifications/read/{notification_id}")
async def mark_notification_read(notification_id: str, user=Depends(get_current_user)):
    await db.notifications.update_one(
        {"user_id": user["user_id"], "notification_id": notification_id},
        {"$set": {"read": True}}
    )
    return {"message": "Marked as read"}

@api_router.post("/notifications/read-all")
async def mark_all_read(user=Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": user["user_id"], "read": False},
        {"$set": {"read": True}}
    )
    return {"message": "All marked as read"}

@api_router.post("/notifications/send")
async def send_notification(req: SendNotificationRequest):
    """Admin endpoint to send notifications"""
    if req.target == "all":
        users = await db.users.find({}, {"user_id": 1, "_id": 0}).to_list(10000)
        for u in users:
            await _create_notification(u["user_id"], req.title, req.description, req.notification_type)
        return {"message": f"Notification sent to {len(users)} users"}
    else:
        user_ids = [uid.strip() for uid in req.target.split(",")]
        for uid in user_ids:
            await _create_notification(uid, req.title, req.description, req.notification_type)
        return {"message": f"Notification sent to {len(user_ids)} users"}

# ---- Offers Routes ----
@api_router.get("/offers")
async def get_offers():
    offers = await db.offers.find({}, {"_id": 0}).to_list(50)
    if not offers:
        offers = await seed_offers()
    return offers

async def seed_offers():
    offers = [
        {"offer_id": "off_001", "title": "Garam Masala Pack", "pack_size": "100g", "coupon_value": 50,
         "description": "Find hidden coupons worth up to ₹50 inside every Manguram Garam Masala 100g pack.",
         "how_to_redeem": "1. Open the pack\n2. Find the coupon code slip\n3. Enter the 6-digit code in the app\n4. Reward added to your wallet instantly!",
         "status": "active", "image_url": "spices"},
        {"offer_id": "off_002", "title": "Haldi Powder Pack", "pack_size": "200g", "coupon_value": 25,
         "description": "Every Manguram Haldi Powder 200g pack comes with guaranteed rewards up to ₹25.",
         "how_to_redeem": "1. Purchase Manguram Haldi Powder\n2. Look for the coupon inside\n3. Redeem in app\n4. Cash out anytime!",
         "status": "active", "image_url": "turmeric"},
        {"offer_id": "off_003", "title": "Red Chilli Powder", "pack_size": "500g", "coupon_value": 100,
         "description": "Big pack, big rewards! Get coupons worth up to ₹100 in Manguram Red Chilli 500g packs.",
         "how_to_redeem": "1. Buy Manguram Red Chilli 500g\n2. Find the hidden code\n3. Redeem on the app\n4. Withdraw to your bank!",
         "status": "active", "image_url": "chilli"},
        {"offer_id": "off_004", "title": "Coriander Powder Pack", "pack_size": "250g", "coupon_value": 20,
         "description": "Manguram Coriander Powder now comes with scratch-and-win coupons worth ₹20.",
         "how_to_redeem": "1. Purchase the 250g pack\n2. Scratch the coupon slip\n3. Enter code in the Redeem tab\n4. Money added instantly!",
         "status": "active", "image_url": "coriander"},
        {"offer_id": "off_005", "title": "Kitchen King Masala", "pack_size": "50g", "coupon_value": 10,
         "description": "Even our smallest packs have rewards! Find ₹10 coupons in Kitchen King 50g packs.",
         "how_to_redeem": "1. Open the Kitchen King pack\n2. Look for the code inside\n3. Redeem via app\n4. Every coupon counts!",
         "status": "active", "image_url": "masala"},
    ]
    for o in offers:
        await db.offers.insert_one(o)
    return offers

# ---- Banners ----
@api_router.get("/banners")
async def get_banners():
    banners = await db.banners.find({}, {"_id": 0}).to_list(10)
    if not banners:
        banners = [
            {"banner_id": "b1", "title": "Spice Rewards Season", "subtitle": "Win up to ₹100 per pack!", "color": "#b42222"},
            {"banner_id": "b2", "title": "New: Kitchen King Masala", "subtitle": "Now with guaranteed rewards", "color": "#f97316"},
            {"banner_id": "b3", "title": "Refer & Earn", "subtitle": "Share with friends, earn together", "color": "#7c3aed"},
        ]
        for b in banners:
            await db.banners.insert_one(b)
    return banners

# ---- Health ----
@api_router.get("/")
async def root():
    return {"message": "Manguram Halwai API", "status": "running"}

@api_router.get("/health")
async def health():
    return {"status": "ok"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await db.users.create_index("user_id", unique=True)
    await db.users.create_index("phone", unique=True)
    await db.wallets.create_index("user_id", unique=True)
    await db.transactions.create_index([("user_id", 1), ("date", -1)])
    await db.redeemed_coupons.create_index("coupon_code", unique=True)
    await db.payout_methods.create_index("user_id")
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Database indexes created")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
