// كل ما يعرفه البوت عن المحل موجود في هذا الملف. عدّل هنا ثم أعد النشر.

export interface Product {
  name: string;
  condition: "جديد" | "مستعمل";
  /** السعر بالدينار الليبي. null = البوت يقول إن السعر يتأكد منه الموظف. */
  priceLyd: number | null;
  available: boolean;
  /** السعة، اللون، حالة البطارية، الضمان... */
  notes?: string;
}

export const SHOP = {
  name: "ميقا موبايل",
  phone: "0912001103",
  address: "طرابلس - بن عاشور",
  delivery: "توصيل لجميع ربوع ليبيا",
  /** null = غير محدد، والبوت لن يخمّن. */
  hours: null as string | null,
  payment: null as string | null,
  warranty: null as string | null,
};

export const PRODUCTS: Product[] = [
  { name: "iPhone 13", condition: "مستعمل", priceLyd: null, available: true },
  { name: "iPhone 14 Pro", condition: "مستعمل", priceLyd: null, available: true },
];
