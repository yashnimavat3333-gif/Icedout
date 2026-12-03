import React, { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { Trash2 } from "react-feather";
import { Link, useNavigate } from "react-router-dom";
import { cartLinesForServer, getStoredCoupon } from "../lib/offerStorage";
import { cartQualifiesForGift, PROMO_GIFT_DETAIL, PROMO_GIFT_NAME } from "../../api/_lib/promoGift.js";
import { EarringPhoto } from "../components/PromoOffer";
import { SaleGiftNote } from "../components/SaleOffer";
import { GiftBox, Holly } from "../components/ChristmasGraphics";

const CartPage = () => {
  const { cart, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const [quote, setQuote] = useState(null);
  const [couponCode, setCouponCode] = useState(() => getStoredCoupon());

  useEffect(() => {
    const sync = () => setCouponCode(getStoredCoupon());
    window.addEventListener("iceyout-coupon", sync);
    return () => window.removeEventListener("iceyout-coupon", sync);
  }, []);

  useEffect(() => {
    if (!couponCode || cart.length === 0) {
      setQuote(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      fetch("/api/leads/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartLinesForServer(cart),
          couponCode,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data?.ok && data.couponCode === couponCode) setQuote(data);
          else setQuote(null);
        })
        .catch(() => setQuote(null));
    }, 300);
    return () => clearTimeout(timer);
  }, [cart, couponCode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [cart]);

  const handleBuyNow = (item) => {
    // Optionally add form prefill data
    const prefill = {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      zipCode: "",
      country: "",
    };

    navigate("/checkout", { state: { buyNow: true, item, prefill } });
  };

  if (cart.length === 0)
    return (
      <div className="min-h-screen flex flex-col justify-center items-center">
        <GiftBox className="mb-4 h-12 w-12" />
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          Your Cart is Empty
        </h2>
        <Link
          to="/"
          className="px-6 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition"
        >
          Go Shopping
        </Link>
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="mb-3 flex items-center gap-3 text-3xl font-light text-gray-800">
        <Holly className="h-8 w-8" />
        Shopping Cart
      </h1>
      <p className="mb-8 text-sm text-[#0c2418]">Wrapped as a gift, with the earrings included when the order qualifies.</p>
      <div className="space-y-6">
        {cart.map((item) => (
          <div
            key={item.$id ?? item.id}
            className="flex items-center justify-between border-b pb-4"
          >
            <div className="flex items-center gap-4">
              <img
                src={
                  item.processedImages?.[0] ||
                  item.image ||
                  "/placeholder-product.jpg"
                }
                alt={item.name}
                className="w-20 h-20 object-cover rounded-md"
              />
              <div>
                <h2 className="text-lg font-medium">{item.name}</h2>
                <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                <p className="text-sm text-gray-500">${item.price}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Remove */}
              <button
                onClick={() => removeFromCart(item.$id ?? item.id)}
                className="text-red-500 hover:text-red-700"
                title="Remove"
              >
                <Trash2 />
              </button>

              {/* Buy Now */}
              <button
                onClick={() => handleBuyNow(item)}
                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                title="Buy now"
              >
                Buy Now
              </button>
            </div>
          </div>
        ))}
      </div>

      {cartQualifiesForGift(cart) ? (
        <div className="mt-6 flex items-center gap-4 border border-[#c6a15b]/50 bg-[#111] p-4 text-white">
          <EarringPhoto className="h-16 w-16 shrink-0" alt="VVS moissanite stud earrings" />
          <div className="flex-1">
            <p className="text-xs uppercase tracking-[0.18em] text-[#d4bc86]">{PROMO_GIFT_NAME}</p>
            <p className="mt-1 text-sm">{PROMO_GIFT_DETAIL}</p>
            <p className="text-xs text-[#d9d0c3]">One complimentary pair for Christmas. Quantity and price cannot be changed.</p>
          </div>
          <p className="text-sm font-medium">$0.00</p>
        </div>
      ) : null}

      {cartQualifiesForGift(cart) ? (
        <div className="mt-4">
          <SaleGiftNote />
        </div>
      ) : null}

      <div className="mt-8 flex justify-between items-center border-t pt-4">
        <div>
          {quote ? (
            <div className="text-gray-800">
              <p className="text-sm text-gray-500">Subtotal: ${Number(quote.subtotal).toFixed(2)}</p>
              <p className="text-sm text-red-600">
                {quote.couponCode} ({quote.discountPercent}%): -${Number(quote.discountAmount).toFixed(2)}
              </p>
              <p className="text-lg font-medium">Total: ${Number(quote.totalUsd).toFixed(2)}</p>
            </div>
          ) : (
            <p className="text-lg text-gray-800 font-medium">
              Total: ${totalPrice.toLocaleString()}
            </p>
          )}
        </div>
        <div className="flex gap-4">
          <button
            onClick={clearCart}
            className="px-4 py-2 border text-gray-700 rounded hover:bg-gray-50"
          >
            Clear Cart
          </button>

          {/* Link to checkout: cart data comes from CartContext */}
          <Link
            to="/checkout"
            className="px-6 py-2 bg-gray-900 text-white rounded hover:bg-gray-800"
          >
            Checkout
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
