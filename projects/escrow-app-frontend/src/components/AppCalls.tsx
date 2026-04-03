import { useWallet } from '@txnlab/use-wallet-react'
import { useSnackbar } from 'notistack'
import { useState } from 'react'
import { HelloWorldFactory } from '../contracts/HelloWorld'
import { OnSchemaBreak, OnUpdate } from '@algorandfoundation/algokit-utils/types/app'
import algosdk from 'algosdk'
import { getAlgodConfigFromViteEnvironment, getIndexerConfigFromViteEnvironment } from '../utils/network/getAlgoClientConfigs'
import { AlgorandClient } from '@algorandfoundation/algokit-utils'

interface AppCallsInterface {
  openModal: boolean
  setModalState: (value: boolean) => void
}

const AppCalls = ({ openModal, setModalState }: AppCallsInterface) => {
  const [loading, setLoading] = useState<boolean>(false)
  const [sellerAddress, setSellerAddress] = useState<string>('')
  const [amount, setAmount] = useState<string>('1000000')
  const { enqueueSnackbar } = useSnackbar()
  const { transactionSigner, activeAddress } = useWallet()

  const algodConfig = getAlgodConfigFromViteEnvironment()
  const indexerConfig = getIndexerConfigFromViteEnvironment()

  const algorand = AlgorandClient.fromConfig({
    algodConfig,
    indexerConfig,
  })

  algorand.setDefaultSigner(transactionSigner)

  const sendAppCall = async () => {
    console.log('sendAppCall started')
    console.log('activeAddress:', activeAddress)
    console.log('sellerAddress:', sellerAddress)
    console.log('amount:', amount)
    console.log('transactionSigner:', transactionSigner)

    if (!activeAddress) {
      enqueueSnackbar('Connect wallet first', { variant: 'error' })
      return
    }

    if (!sellerAddress) {
      enqueueSnackbar('Enter seller address', { variant: 'error' })
      return
    }

    setLoading(true)

    try {
      console.log('creating factory...')
      const factory = new HelloWorldFactory({
        defaultSender: activeAddress,
        algorand,
      })

      console.log('deploying...')
      const deployResult = await factory.deploy({
        onSchemaBreak: OnSchemaBreak.AppendApp,
        onUpdate: OnUpdate.AppendApp,
      })

      console.log('deployResult:', deployResult)

      const { appClient } = deployResult

      console.log('calling createOrder...')
      const response = await appClient.send.createOrder({
        args: {
          buyer: algosdk.decodeAddress(activeAddress).publicKey,
          seller: algosdk.decodeAddress(sellerAddress).publicKey,
          amount: BigInt(amount),
        },
      })

      console.log('response:', response)
      enqueueSnackbar(`Order created successfully: ${response.return}`, { variant: 'success' })
    } catch (e) {
      console.error('FULL ERROR:', e)
      enqueueSnackbar(`Error: ${e instanceof Error ? e.message : String(e)}`, { variant: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog id="appcalls_modal" className={`modal ${openModal ? 'modal-open' : ''} bg-slate-200`}>
      <form method="dialog" className="modal-box">
        <h3 className="font-bold text-lg">Create Escrow Order</h3>
        <br />

        <input
          type="text"
          placeholder="Enter seller wallet address"
          className="input input-bordered w-full mb-3"
          value={sellerAddress}
          onChange={(e) => setSellerAddress(e.target.value)}
        />

        <input
          type="text"
          placeholder="Enter amount in microAlgos (example: 1000000)"
          className="input input-bordered w-full"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <div className="modal-action">
          <button type="button" className="btn" onClick={() => setModalState(!openModal)}>
            Close
          </button>

          <button type="button" className="btn" onClick={sendAppCall}>
            {loading ? <span className="loading loading-spinner" /> : 'Create Order'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default AppCalls