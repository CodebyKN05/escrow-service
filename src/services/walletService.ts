import { PeraWalletConnect } from '@perawallet/connect'

export const peraWallet = new PeraWalletConnect()

export const connectWallet = async () => {
  try {
    const accounts = await peraWallet.connect()
    return accounts[0]
  } catch (error) {
    console.error('Wallet connection failed:', error)
    return null
  }
}