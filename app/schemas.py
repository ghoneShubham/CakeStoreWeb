from datetime import date

from pydantic import BaseModel, Field


class OrderItem(BaseModel):
    product_id: int
    weight: str
    diet: str
    qty: int = Field(1, ge=1, le=10)
    message: str = Field("", max_length=30)
    addons: list[str] = []


class OrderCreate(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    phone: str = Field(pattern=r"^[6-9]\d{9}$")
    method: str = Field(pattern="^(delivery|pickup)$")
    address: str = Field("", max_length=300)
    pincode: str = ""
    date: date
    slot: str
    items: list[OrderItem] = Field(min_length=1, max_length=20)


class LoginRequest(BaseModel):
    email: str = Field(pattern=r"^\S+@\S+\.\S+$", max_length=100)
    password: str = Field(min_length=8, max_length=100)


class ProfileUpdate(BaseModel):
    name: str = Field("", max_length=60)
    phone: str = Field("", max_length=10)
    address: str = Field("", max_length=300)
    pincode: str = Field("", max_length=6)
