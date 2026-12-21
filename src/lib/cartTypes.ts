// Shape of /cart-data.json, shared by the page that builds it and the cart in the browser.
export interface CartDataItem {
  id: string;
  type: 'product' | 'bundle';
  name: string;
  url: string;
  image: string | null;
  imageAlt: string;
  price: number;
  inStock: boolean;
  variants: { key: string; name: string; price: number; inStock: boolean }[];
}

export interface CartData {
  items: Record<string, CartDataItem>;
  suggestion: string | null;
  freeShippingOver: number | null;
}
