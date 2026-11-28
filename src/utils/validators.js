const mongoose = require("mongoose");
const httpError = require("./httpError");

function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw httpError(400, `Provide ${label} as a JSON object`);
  }
}

function validateObjectId(id, label = "record") {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, `Invalid ${label} id`);
}

function validateProductInput(body, partial = false) {
  assertObject(body, "product fields");
  const fields = ["name", "category", "price", "stock", "description", "image"];
  const product = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) product[field] = body[field];
  }
  const required = ["name", "category", "price", "stock", "image"];
  if (!partial && required.some((field) => product[field] === undefined || product[field] === "")) {
    throw httpError(400, "Name, category, price, stock, and image are required");
  }
  if (partial && Object.keys(product).length === 0) {
    throw httpError(400, "Provide at least one product field to update");
  }
  for (const field of ["name", "category", "description", "image"]) {
    if (product[field] !== undefined && typeof product[field] !== "string") {
      throw httpError(400, `${field} must be text`);
    }
  }
  for (const field of ["price", "stock"]) {
    if (product[field] !== undefined) {
      if ((typeof product[field] !== "number" && typeof product[field] !== "string") ||
          (typeof product[field] === "string" && !product[field].trim())) {
        throw httpError(400, `${field} must be a valid number`);
      }
      product[field] = Number(product[field]);
      if (!Number.isFinite(product[field]) || product[field] < 0 ||
          (field === "stock" && !Number.isSafeInteger(product[field]))) {
        throw httpError(400, `${field} must be a valid non-negative ${field === "stock" ? "integer" : "number"}`);
      }
    }
  }
  return product;
}

function validateLeadInput(body) {
  assertObject(body, "enquiry fields");
  const { name, phone, email = "", product = "", quantity, message = "" } = body;
  if ((typeof quantity !== "number" && typeof quantity !== "string") ||
      (typeof quantity === "string" && !quantity.trim())) {
    throw httpError(400, "Quantity must be a positive whole number");
  }
  const parsedQuantity = Number(quantity);
  if (typeof name !== "string" || !name.trim() || typeof phone !== "string" || !phone.trim() ||
      typeof email !== "string" || typeof product !== "string" || typeof message !== "string" ||
      !Number.isSafeInteger(parsedQuantity) || parsedQuantity < 1) {
    throw httpError(400, "Name, phone, and a positive whole-number quantity are required");
  }
  if (name.trim().length > 120 || phone.trim().length > 30 ||
      email.length > 254 || product.trim().length > 120 || message.length > 2000) {
    throw httpError(400, "Enquiry fields exceed the maximum allowed length");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, "Enter a valid email address");
  }
  return {
    name: name.trim(),
    phone: phone.trim(),
    email: email.toLowerCase().trim(),
    product: product.trim() || "General enquiry",
    quantity: parsedQuantity,
    message: message.trim(),
  };
}

function validateLeadUpdate(body) {
  assertObject(body, "lead updates");
  const allowedFields = ["status", "notes", "followUpDate"];
  const supplied = allowedFields.filter((field) => Object.prototype.hasOwnProperty.call(body, field));
  if (!supplied.length) throw httpError(400, "Provide status, notes, or followUpDate to update");
  const updates = {};
  if (body.status !== undefined) {
    if (!["New", "Contacted", "Converted", "Lost"].includes(body.status)) {
      throw httpError(400, "Invalid lead status");
    }
    updates.status = body.status;
  }
  if (body.notes !== undefined) {
    if (typeof body.notes !== "string" || body.notes.length > 5000) {
      throw httpError(400, "Notes must be 5000 characters or fewer");
    }
    updates.notes = body.notes;
  }
  if (body.followUpDate !== undefined) {
    if (body.followUpDate === null || body.followUpDate === "") {
      updates.followUpDate = null;
    } else {
      const date = new Date(body.followUpDate);
      if (Number.isNaN(date.getTime())) throw httpError(400, "Invalid follow-up date");
      updates.followUpDate = date;
    }
  }
  return updates;
}

function validateOrderInput(body) {
  assertObject(body, "order details");
  const { items, address, paymentMethod } = body;
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw httpError(400, "Add between 1 and 50 order items");
  }
  const addressFields = ["name", "phone", "line", "city", "pin"];
  if (!address || !addressFields.every((field) =>
    typeof address[field] === "string" && address[field].trim().length > 0
  ) || !/^[0-9+()\-\s]{7,20}$/.test(address.phone.trim()) ||
    !/^[A-Za-z0-9\- ]{4,12}$/.test(address.pin.trim())) {
    throw httpError(400, "Enter a valid delivery address, phone, and PIN code");
  }
  if (!["cod", "razorpay"].includes(paymentMethod)) {
    throw httpError(400, "Choose Cash on Delivery or Razorpay");
  }

  const quantities = new Map();
  for (const item of items) {
    if (!item || (typeof item.quantity !== "number" && typeof item.quantity !== "string") ||
        (typeof item.quantity === "string" && !item.quantity.trim())) {
      throw httpError(400, "Each item needs a valid product and positive whole-number quantity");
    }
    if (!item || !mongoose.isValidObjectId(item.product) ||
        !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
      throw httpError(400, "Each item needs a valid product and positive whole-number quantity");
    }
    const id = new mongoose.Types.ObjectId(item.product).toString();
    const quantity = (quantities.get(id) || 0) + Number(item.quantity);
    if (!Number.isSafeInteger(quantity)) throw httpError(400, "Requested quantity is too large");
    quantities.set(id, quantity);
  }
  return { quantities, address, paymentMethod };
}

function validateOrderStatusInput(id, status) {
  validateObjectId(id, "order");
  if (!["Pending", "Paid", "Shipped", "Delivered", "Cancelled"].includes(status)) {
    throw httpError(400, "Invalid order status");
  }
}

function validatePaymentVerification(body) {
  assertObject(body, "payment details");
  const {
    orderId,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = body;
  validateObjectId(orderId, "order");
  if (typeof razorpayOrderId !== "string" || !razorpayOrderId ||
      typeof paymentId !== "string" || !paymentId ||
      typeof signature !== "string" || !signature) {
    throw httpError(400, "Incomplete payment verification details");
  }
  return { orderId, razorpayOrderId, paymentId, signature };
}

function normalizeMobileNumber(value) {
  if (typeof value !== "string") return null;
  let digits = value.replace(/[\s()+-]/g, "");
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function validateAuthInput(body, registration = false, requirePhone = registration) {
  assertObject(body, registration ? "account details" : "login details");
  const { name, email, phone, password } = body;
  const identifier = body.identifier ?? email;
  if (registration && (typeof name !== "string" || !name.trim() || name.trim().length > 120)) {
    throw httpError(400, "Enter a valid name");
  }
  if (typeof email !== "string" || !email.trim() || email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    if (registration) throw httpError(400, "Enter a valid email address");
  }
  if (registration && requirePhone && !normalizeMobileNumber(phone)) {
    throw httpError(400, "Enter a valid 10-digit Indian mobile number");
  }
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72 ||
      (registration && password.length < 8)) {
    throw httpError(400, registration
      ? "Password must contain at least 8 characters and be 72 bytes or fewer"
      : "Enter a valid password of 72 bytes or fewer");
  }
  if (registration) {
    return {
      name,
      email: email.toLowerCase().trim(),
      password,
      ...(requirePhone ? { phone: normalizeMobileNumber(phone) } : {}),
    };
  }
  if (typeof identifier !== "string" || !identifier.trim()) {
    throw httpError(400, "Enter your email address or mobile number");
  }
  if (identifier.includes("@")) {
    if (identifier.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) {
      throw httpError(400, "Enter a valid email address or mobile number");
    }
    return { identifier: identifier.toLowerCase().trim(), password };
  }
  const normalizedPhone = normalizeMobileNumber(identifier);
  if (!normalizedPhone) throw httpError(400, "Enter a valid email address or 10-digit mobile number");
  return { identifier: normalizedPhone, password };
}

function validateStaffAccountInput(body) {
  const { name, email, password } = validateAuthInput(body, true, false);
  const role = body.role;
  if (!["admin", "sales"].includes(role)) {
    throw httpError(400, "Staff role must be admin or sales");
  }
  return { name, email, password, role };
}

module.exports = {
  assertObject,
  validateObjectId,
  validateAuthInput,
  validateStaffAccountInput,
  validateProductInput,
  validateLeadInput,
  validateLeadUpdate,
  validateOrderInput,
  validateOrderStatusInput,
  validatePaymentVerification,
  normalizeMobileNumber,
};
