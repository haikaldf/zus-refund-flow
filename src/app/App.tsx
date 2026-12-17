import { OrderPage } from './OrderPage'

/** The back office's router would supply the order ID. Navigation is out of scope here. */
const ORDER_ID = 'ORD-10482'

export function App() {
  return <OrderPage orderId={ORDER_ID} />
}
