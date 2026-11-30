/**
 * In-browser simulated backend for Digesty using IndexedDB.
 *
 * All data stays in the visitor's browser. Nothing is sent to any server.
 * Passwords are stored only as salted PBKDF2/SHA-256 hashes via Web Crypto.
 * Card numbers, expiry and CVV are never stored.
 */

import {
  studentProfile,
  orderHistory,
  studentReviews,
  type StudentReview,
} from '../data/demo';

export const DB_NAME = 'digesty-db';
export const DB_VERSION = 1;

export type UserRole = 'user' | 'admin';

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  createdAt: number;
};

export type Session = {
  token: string;
  userId: string;
  expiresAt: number;
};

export type DbProfile = {
  userId: string;
  conditions: string[];
  allergies: string[];
  intolerances: string[];
  preferences: string[];
  avoidFoods: string[];
  updatedAt: number;
};

export type OrderItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  type: 'dish' | 'plan';
};

export type Order = {
  id: string;
  orderNumber: string;
  userId: string | null;
  guestContact: { name: string; phone: string } | null;
  items: OrderItem[];
  totalCents: number;
  deliveryPoint: string;
  paymentMethod: string;
  status: string;
  createdAt: number;
  updatedAt: number;
  paidAt: number | null;
};

export type Review = {
  id: string;
  userId: string;
  dish: string;
  rating: number;
  comment: string;
  createdAt: number;
};

export type Ticket = {
  id: string;
  userId: string;
  subject: string;
  message: string;
  status: 'open' | 'in-progress' | 'closed';
  createdAt: number;
  updatedAt: number;
};

export type SeedAdmin = {
  name: string;
  email: string;
  password: string;
};

export const orderSteps = [
  'Pedido recibido',
  'Pago confirmado',
  'En preparación',
  'Listo para despacho',
  'En camino',
  'Entregado',
] as const;

let STATUS_INTERVAL_MS = 45_000;

try {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    const override = window.sessionStorage.getItem('__digesty-status-interval');
    if (override) STATUS_INTERVAL_MS = parseInt(override, 10);
  }
} catch {
  // Storage may be disabled.
}

export function setStatusInterval(ms: number): void {
  STATUS_INTERVAL_MS = ms;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem('__digesty-status-interval', String(ms));
    }
  } catch {
    // Storage may be disabled.
  }
}

export const SEED_ADMINS: SeedAdmin[] = [
  { name: 'Caleb', email: 'caleb@digesty.example', password: 'Digesty2025!' },
  { name: 'Andrea', email: 'andrea@digesty.example', password: 'Digesty2025!' },
  { name: 'Mariajose', email: 'mariajose@digesty.example', password: 'Digesty2025!' },
  { name: 'Rodrigo', email: 'rodrigo@digesty.example', password: 'Digesty2025!' },
];

export const SEED_USER_PASSWORD = 'Digesty2025!';

const STORE_USERS = 'users';
const STORE_SESSIONS = 'sessions';
const STORE_PROFILES = 'profiles';
const STORE_ORDERS = 'orders';
const STORE_REVIEWS = 'reviews';
const STORE_TICKETS = 'tickets';

let dbPromise: Promise<IDBDatabase> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function generateId(): string {
  const array = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < array.length; i += 1) array[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const saltArray = new Uint8Array(16);
  crypto.getRandomValues(saltArray);
  const salt = arrayBufferToBase64(saltArray.buffer);
  const hash = await derivePassword(password, saltArray.buffer);
  return { hash, salt };
}

async function derivePassword(password: string, salt: ArrayBuffer): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return arrayBufferToBase64(derived);
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  try {
    const saltBuffer = base64ToArrayBuffer(salt);
    const expected = await derivePassword(password, saltBuffer);
    return expected === hash;
  } catch {
    return false;
  }
}

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB is not available'));
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_USERS)) {
        const users = db.createObjectStore(STORE_USERS, { keyPath: 'id' });
        users.createIndex('email', 'email', { unique: true });
      }
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        const sessions = db.createObjectStore(STORE_SESSIONS, { keyPath: 'token' });
        sessions.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PROFILES)) {
        db.createObjectStore(STORE_PROFILES, { keyPath: 'userId' });
      }
      if (!db.objectStoreNames.contains(STORE_ORDERS)) {
        const orders = db.createObjectStore(STORE_ORDERS, { keyPath: 'id' });
        orders.createIndex('orderNumber', 'orderNumber', { unique: true });
        orders.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_REVIEWS)) {
        const reviews = db.createObjectStore(STORE_REVIEWS, { keyPath: 'id' });
        reviews.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_TICKETS)) {
        const tickets = db.createObjectStore(STORE_TICKETS, { keyPath: 'id' });
        tickets.createIndex('userId', 'userId', { unique: false });
      }
    };
  });

  return dbPromise;
}

function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  callback: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = callback(store);
        request.onerror = () => reject(request.error ?? new Error(`IndexedDB error on ${storeName}`));
        request.onsuccess = () => resolve(request.result);
      }),
  );
}

export async function getAllUsers(): Promise<User[]> {
  return withStore(STORE_USERS, 'readonly', (store) => store.getAll());
}

export async function getUserById(id: string): Promise<User | null> {
  return withStore(STORE_USERS, 'readonly', (store) => store.get(id));
}

export async function getUserByEmail(email: string): Promise<User | null> {
  return withStore(STORE_USERS, 'readonly', (store) => {
    const index = store.index('email');
    return index.get(email.toLowerCase().trim());
  });
}

export async function createUser(input: {
  email: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  password: string;
  role?: UserRole;
}): Promise<User> {
  const existing = await getUserByEmail(input.email);
  if (existing) {
    throw new Error('Ya existe una cuenta con este correo.');
  }
  const { hash, salt } = await hashPassword(input.password);
  const user: User = {
    id: generateId(),
    email: input.email.toLowerCase().trim(),
    name: input.name.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    address: input.address.trim(),
    passwordHash: hash,
    salt,
    role: input.role ?? 'user',
    createdAt: Date.now(),
  };
  await withStore(STORE_USERS, 'readwrite', (store) => store.put(user));
  return user;
}

export async function loginUser(email: string, password: string): Promise<User | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  const valid = await verifyPassword(password, user.passwordHash, user.salt);
  return valid ? user : null;
}

export async function createSession(userId: string): Promise<Session> {
  const token = generateId();
  const session: Session = {
    token,
    userId,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  };
  await withStore(STORE_SESSIONS, 'readwrite', (store) => store.put(session));
  return session;
}

export async function getSession(token: string): Promise<Session | null> {
  return withStore(STORE_SESSIONS, 'readonly', (store) => store.get(token));
}

export async function deleteSession(token: string): Promise<void> {
  await withStore(STORE_SESSIONS, 'readwrite', (store) => store.delete(token));
}

export async function getProfile(userId: string): Promise<DbProfile | null> {
  return withStore(STORE_PROFILES, 'readonly', (store) => store.get(userId));
}

export async function saveProfile(userId: string, profile: Partial<DbProfile>): Promise<DbProfile> {
  const existing = await getProfile(userId);
  const updated: DbProfile = {
    userId,
    conditions: profile.conditions ?? existing?.conditions ?? [],
    allergies: profile.allergies ?? existing?.allergies ?? [],
    intolerances: profile.intolerances ?? existing?.intolerances ?? [],
    preferences: profile.preferences ?? existing?.preferences ?? [],
    avoidFoods: profile.avoidFoods ?? existing?.avoidFoods ?? [],
    updatedAt: Date.now(),
  };
  await withStore(STORE_PROFILES, 'readwrite', (store) => store.put(updated));
  return updated;
}

export async function getOrderById(id: string): Promise<Order | null> {
  return withStore(STORE_ORDERS, 'readonly', (store) => store.get(id));
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  return withStore(STORE_ORDERS, 'readonly', (store) => {
    const index = store.index('orderNumber');
    return index.get(orderNumber);
  });
}

export async function getOrdersByUser(userId: string): Promise<Order[]> {
  return withStore(STORE_ORDERS, 'readonly', (store) => {
    const index = store.index('userId');
    return index.getAll(userId);
  });
}

export async function getAllOrders(): Promise<Order[]> {
  return withStore(STORE_ORDERS, 'readonly', (store) => store.getAll());
}

export async function createOrder(input: {
  orderNumber: string;
  userId: string | null;
  guestContact: { name: string; phone: string } | null;
  items: OrderItem[];
  totalCents: number;
  deliveryPoint: string;
  paymentMethod: string;
  status?: string;
  createdAt?: number;
  paidAt?: number | null;
}): Promise<Order> {
  const order: Order = {
    id: generateId(),
    orderNumber: input.orderNumber,
    userId: input.userId,
    guestContact: input.guestContact,
    items: input.items,
    totalCents: input.totalCents,
    deliveryPoint: input.deliveryPoint,
    paymentMethod: input.paymentMethod,
    status: input.status ?? orderSteps[0],
    createdAt: input.createdAt ?? Date.now(),
    updatedAt: input.createdAt ?? Date.now(),
    paidAt: input.paidAt ?? null,
  };
  await withStore(STORE_ORDERS, 'readwrite', (store) => store.put(order));
  return order;
}

export async function updateOrderStatus(id: string, status: string): Promise<Order | null> {
  const order = await getOrderById(id);
  if (!order) return null;
  order.status = status;
  order.updatedAt = Date.now();
  await withStore(STORE_ORDERS, 'readwrite', (store) => store.put(order));
  return order;
}

export async function getReviewsByUser(userId: string): Promise<Review[]> {
  return withStore(STORE_REVIEWS, 'readonly', (store) => {
    const index = store.index('userId');
    return index.getAll(userId);
  });
}

export async function createReview(input: {
  userId: string;
  dish: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  const review: Review = {
    id: generateId(),
    userId: input.userId,
    dish: input.dish,
    rating: input.rating,
    comment: input.comment,
    createdAt: Date.now(),
  };
  await withStore(STORE_REVIEWS, 'readwrite', (store) => store.put(review));
  return review;
}

export async function getTicketsByUser(userId: string): Promise<Ticket[]> {
  return withStore(STORE_TICKETS, 'readonly', (store) => {
    const index = store.index('userId');
    return index.getAll(userId);
  });
}

export async function getAllTickets(): Promise<Ticket[]> {
  return withStore(STORE_TICKETS, 'readonly', (store) => store.getAll());
}

export async function createTicket(input: {
  userId: string;
  subject: string;
  message: string;
}): Promise<Ticket> {
  const ticket: Ticket = {
    id: generateId(),
    userId: input.userId,
    subject: input.subject,
    message: input.message,
    status: 'open',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await withStore(STORE_TICKETS, 'readwrite', (store) => store.put(ticket));
  return ticket;
}

export async function updateTicketStatus(
  id: string,
  status: Ticket['status'],
): Promise<Ticket | null> {
  const ticket = await withStore(STORE_TICKETS, 'readonly', (store) => store.get(id));
  if (!ticket) return null;
  ticket.status = status;
  ticket.updatedAt = Date.now();
  await withStore(STORE_TICKETS, 'readwrite', (store) => store.put(ticket));
  return ticket;
}

export function computeOrderStatus(order: Order): string {
  const stepIndex = orderSteps.indexOf(order.status);
  if (stepIndex < 0) return order.status;
  if (stepIndex >= orderSteps.length - 1) return order.status;

  const elapsed = Date.now() - order.createdAt;
  const interval = STATUS_INTERVAL_MS;
  const advance = Math.floor(elapsed / interval);
  const nextIndex = Math.min(orderSteps.length - 1, Math.max(stepIndex, advance));
  return orderSteps[nextIndex];
}

export async function refreshOrderStatus(order: Order): Promise<Order> {
  const computed = computeOrderStatus(order);
  if (computed !== order.status) {
    const updated = await updateOrderStatus(order.id, computed);
    if (updated) return updated;
  }
  return order;
}

export async function clearDatabase(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(
    [STORE_USERS, STORE_SESSIONS, STORE_PROFILES, STORE_ORDERS, STORE_REVIEWS, STORE_TICKETS],
    'readwrite',
  );
  tx.objectStore(STORE_USERS).clear();
  tx.objectStore(STORE_SESSIONS).clear();
  tx.objectStore(STORE_PROFILES).clear();
  tx.objectStore(STORE_ORDERS).clear();
  tx.objectStore(STORE_REVIEWS).clear();
  tx.objectStore(STORE_TICKETS).clear();
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear database'));
  });
}

export async function resetDatabase(): Promise<void> {
  await clearDatabase();
  await seedDatabase();
}

export async function seedDatabase(): Promise<void> {
  // Seed admins.
  const adminUsers: User[] = [];
  for (const admin of SEED_ADMINS) {
    const { hash, salt } = await hashPassword(admin.password);
    const user: User = {
      id: generateId(),
      email: admin.email.toLowerCase(),
      name: admin.name,
      phone: '+51 900 000 000',
      city: 'Arequipa, Perú',
      address: 'Oficinas Digesty',
      passwordHash: hash,
      salt,
      role: 'admin',
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
    };
    adminUsers.push(user);
  }

  // Seed demo client user.
  const demoUserPassword = SEED_USER_PASSWORD;
  const { hash: demoHash, salt: demoSalt } = await hashPassword(demoUserPassword);
  const demoUser: User = {
    id: 'demo-camila-001',
    email: studentProfile.email,
    name: studentProfile.firstName,
    phone: studentProfile.phone,
    city: studentProfile.city,
    address: studentProfile.address,
    passwordHash: demoHash,
    salt: demoSalt,
    role: 'user',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
  };

  const allUsers = [...adminUsers, demoUser];
  const db = await openDb();
  const tx = db.transaction(
    [STORE_USERS, STORE_PROFILES, STORE_ORDERS, STORE_REVIEWS, STORE_TICKETS],
    'readwrite',
  );

  for (const user of allUsers) {
    tx.objectStore(STORE_USERS).put(user);
  }

  tx.objectStore(STORE_PROFILES).put({
    userId: demoUser.id,
    conditions: ['Gastritis'],
    allergies: studentProfile.allergies,
    intolerances: ['Lactosa'],
    preferences: [],
    avoidFoods: [],
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
  });

  const now = Date.now();
  const orderRows = orderHistory.map((row, index) => {
    const dishItem: OrderItem = {
      id: `seed-dish-${index}`,
      name: row.dish,
      price: Math.round(row.total * 100),
      quantity: 1,
      type: 'dish',
    };
    const createdAt = now - (orderHistory.length - index) * 1000 * 60 * 60 * 24;
    const status = row.status === 'Cancelado' ? row.status : orderSteps[orderSteps.length - 1];
    const order: Order = {
      id: generateId(),
      orderNumber: `DGT-${100000 + index}`,
      userId: demoUser.id,
      guestContact: null,
      items: [dishItem],
      totalCents: Math.round(row.total * 100),
      deliveryPoint: 'Biblioteca central',
      paymentMethod: row.payment === 'confirmado' ? 'Yape' : 'Pendiente',
      status,
      createdAt,
      updatedAt: createdAt,
      paidAt: row.payment === 'confirmado' ? createdAt : null,
    };
    return order;
  });

  for (const order of orderRows) {
    tx.objectStore(STORE_ORDERS).put(order);
  }

  const reviews: StudentReview[] = studentReviews;
  for (const review of reviews) {
    tx.objectStore(STORE_REVIEWS).put({
      id: generateId(),
      userId: demoUser.id,
      dish: review.dish,
      rating: review.rating,
      comment: review.comment,
      createdAt: now - 1000 * 60 * 60 * 24,
    });
  }

  tx.objectStore(STORE_TICKETS).put({
    id: generateId(),
    userId: demoUser.id,
    subject: 'Consulta sobre mi plan mensual',
    message: '¿Puedo pausar mi suscripción por una semana?',
    status: 'open',
    createdAt: now - 1000 * 60 * 60 * 12,
    updatedAt: now - 1000 * 60 * 60 * 12,
  });

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to seed database'));
  });
}

let seeded = false;
let seedingPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    const users = await getAllUsers();
    const hasAdmin = users.some((user) => user.role === 'admin');
    if (users.length === 0 || !hasAdmin) {
      await seedDatabase();
    }
    seeded = true;
  })();
  return seedingPromise;
}

// Expose a small global API for debugging and tests.
if (typeof window !== 'undefined') {
  const api = {
    getAllUsers,
    getUserByEmail,
    getOrderByNumber,
    getAllOrders,
    createUser,
    loginUser,
    saveProfile,
    createOrder,
    createReview,
    createTicket,
    resetDatabase,
    clearDatabase,
    ensureSeeded,
    setStatusInterval,
    orderSteps,
    SEED_ADMINS,
    SEED_USER_PASSWORD,
  };
  (window as unknown as { __digesty?: { db: typeof api } }).__digesty = {
    ...(window as unknown as { __digesty?: Record<string, unknown> }).__digesty,
    db: api,
  };
}
