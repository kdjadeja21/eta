import { getDb } from "./firebase";
import {
  collection,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
  getDoc,
  writeBatch,
} from "firebase/firestore";
import { ExpenseType } from "./types";

export interface Expense {
  id: string;
  amount: number;
  type: ExpenseType;
  date: Date;
  category: string;
  subcategory?: string;
  description?: string;
  paidBy: string;
  tags?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export type ExpenseFormData = Omit<Expense, "createdAt" | "updatedAt" | "id">;

function mapExpenseDoc(docSnap: QueryDocumentSnapshot<DocumentData>): Expense {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    date: data.date.toDate(),
    createdAt: data.createdAt?.toDate(),
    updatedAt: data.updatedAt?.toDate(),
  } as Expense;
}

export const expenseService = {
  async getExpenses(userId: string, startDate?: Date, endDate?: Date) {
    const db = await getDb();
    const expensesRef = collection(db, "expenses");
    let q = query(
      expensesRef,
      where("userId", "==", userId),
      orderBy("date", "desc")
    );

    if (startDate && endDate) {
      q = query(
        expensesRef,
        where("userId", "==", userId),
        where("date", ">=", Timestamp.fromDate(startDate)),
        where("date", "<=", Timestamp.fromDate(endDate)),
        orderBy("date", "desc")
      );
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapExpenseDoc);
  },

  subscribeToExpenses(
    userId: string,
    startDate: Date,
    endDate: Date,
    onData: (expenses: Expense[], meta: { fromCache: boolean }) => void,
    onError?: (error: Error) => void,
  ): () => void {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void getDb()
      .then((db) => {
        if (cancelled) {
          return;
        }

        const q = query(
          collection(db, "expenses"),
          where("userId", "==", userId),
          where("date", ">=", Timestamp.fromDate(startDate)),
          where("date", "<=", Timestamp.fromDate(endDate)),
          orderBy("date", "desc"),
        );

        unsubscribe = onSnapshot(
          q,
          { includeMetadataChanges: true },
          (snapshot) => {
            onData(snapshot.docs.map(mapExpenseDoc), {
              fromCache: snapshot.metadata.fromCache,
            });
          },
          (error) => {
            onError?.(error);
          },
        );
      })
      .catch((error) => {
        if (!cancelled) {
          onError?.(
            error instanceof Error
              ? error
              : new Error("Failed to subscribe to expenses"),
          );
        }
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  },

  async addExpense(userId: string, expense: ExpenseFormData, id: string) {
    const db = await getDb();
    const { id: _ignoredId, ...expenseWithoutId } = expense as any;
    const now = new Date();
    const expenseData = {
      ...expenseWithoutId,
      userId,
      date: Timestamp.fromDate(expense.date),
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
    };

    await setDoc(doc(db, "expenses", id), expenseData);

    return {
      id,
      ...expenseWithoutId,
      createdAt: now,
      updatedAt: now,
    };
  },

  async updateExpense(id: string, expense: Partial<ExpenseFormData>) {
    const db = await getDb();
    const expenseRef = doc(db, "expenses", id);
    const docSnap = await getDoc(expenseRef);
    if (docSnap.exists()) {
      const updateData: DocumentData = {
        ...expense,
        updatedAt: Timestamp.fromDate(new Date()),
      };

      if (expense.date) {
        updateData.date = Timestamp.fromDate(expense.date);
      }

      await updateDoc(expenseRef, updateData);
    } else {
      console.error("Document does not exist!");
    }
  },

  async deleteExpense(id: string) {
    const db = await getDb();
    const expenseRef = doc(db, "expenses", id);
    await deleteDoc(expenseRef);
  },

  async deleteExpenses(ids: string[]) {
    if (ids.length === 0) {
      return;
    }

    const db = await getDb();
    const batchSize = 500;
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = writeBatch(db);
      ids.slice(i, i + batchSize).forEach((id) => {
        batch.delete(doc(db, "expenses", id));
      });

      await batch.commit();
    }
  },

  async getCategories(userId: string) {
    const db = await getDb();
    const categoriesRef = collection(db, `users/${userId}/categories`);
    const snapshot = await getDocs(categoriesRef);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  },

  async addCategory(
    userId: string,
    name: string,
    subcategories: string[] = []
  ) {
    const db = await getDb();
    const now = Timestamp.fromDate(new Date());
    await addDoc(collection(db, `users/${userId}/categories`), {
      name,
      subcategories,
      createdAt: now,
      updatedAt: now,
    });
  },

  async getCashTransactions(userId: string) {
    const db = await getDb();
    const cashRef = collection(db, "cashTransactions");
    const snapshot = await getDocs(
      query(cashRef, where("userId", "==", userId), orderBy("date", "desc"))
    );
    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: data.date.toDate(),
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
      };
    });
  },

  async addCashTransaction(
    userId: string,
    amount: number,
    description?: string
  ) {
    const db = await getDb();
    const now = new Date();
    const cashData = {
      userId,
      amount,
      description: description ? description : "",
      date: Timestamp.fromDate(now),
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
    };

    const docRef = await addDoc(collection(db, "cashTransactions"), cashData);

    return {
      id: docRef.id,
      ...cashData,
      date: now,
      createdAt: now,
      updatedAt: now,
    };
  },

  async getTotalExpenses(userId: string, startDate?: Date, endDate?: Date) {
    const expenses = await this.getExpenses(userId, startDate, endDate);
    return expenses.reduce((total, expense) => total + expense.amount, 0);
  },

  async getExpensesByCategory(
    userId: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const expenses = await this.getExpenses(userId, startDate, endDate);
    return expenses.reduce((acc, expense) => {
      if (!acc[expense.category]) {
        acc[expense.category] = 0;
      }
      acc[expense.category] += expense.amount;
      return acc;
    }, {} as Record<string, number>);
  },
};
