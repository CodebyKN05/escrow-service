import * as algots from '@algorandfoundation/algorand-typescript'
import { Contract } from '@algorandfoundation/algorand-typescript'

export class HelloWorld extends Contract {
  buyer = algots.GlobalState<algots.bytes>({
    key: 'buyer',
    initialValue: algots.Bytes(),
  })

  seller = algots.GlobalState<algots.bytes>({
    key: 'seller',
    initialValue: algots.Bytes(),
  })

  amount = algots.GlobalState<algots.uint64>({
    key: 'amount',
    initialValue: algots.Uint64(0),
  })

  status = algots.GlobalState<algots.uint64>({
    key: 'status',
    initialValue: algots.Uint64(0),
  })

  createOrder(buyer: algots.bytes, seller: algots.bytes, amount: algots.uint64): string {
    this.buyer.value = buyer
    this.seller.value = seller
    this.amount.value = amount
    this.status.value = algots.Uint64(0)
    return 'ORDER_CREATED'
  }

  markFunded(): string {
    algots.assert(this.status.value === algots.Uint64(0), 'Invalid state')
    this.status.value = algots.Uint64(1)
    return 'FUNDED'
  }

  markDelivered(): string {
    algots.assert(this.status.value === algots.Uint64(1), 'Not funded')
    this.status.value = algots.Uint64(2)
    return 'DELIVERED'
  }

  confirmReceipt(): string {
    algots.assert(this.status.value === algots.Uint64(2), 'Not delivered')

    algots.itxn
      .payment({
        receiver: this.seller.value,
        amount: this.amount.value,
      })
      .submit()

    this.status.value = algots.Uint64(3)
    return 'COMPLETED'
  }

  refundBuyer(): string {
    algots.assert(
      this.status.value === algots.Uint64(1) || this.status.value === algots.Uint64(5),
      'Refund not allowed'
    )

    algots.itxn
      .payment({
        receiver: this.buyer.value,
        amount: this.amount.value,
      })
      .submit()

    this.status.value = algots.Uint64(4)
    return 'REFUNDED'
  }

  raiseDispute(): string {
    algots.assert(this.status.value === algots.Uint64(2), 'Cannot dispute')
    this.status.value = algots.Uint64(5)
    return 'DISPUTED'
  }
}