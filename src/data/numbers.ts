export type CountryCode = 'IN' | 'US'

export interface VirtualNumberItem {
  id: string
  number: string
  country: CountryCode
  countryLabel: string
  priceDisplay: string
  amountNumeric: number
  upiAmountInr: number
}

export const UPI_MERCHANT_NAME = 'Sandeep Sah'
export const UPI_ID = '8796468318@ptyes'
export const SUPPORT_WHATSAPP_NUMBER = '918796468318'
export const SUPPORT_WHATSAPP_DISPLAY = '+91 87964 68318'
export const DEFAULT_ACTIVE_INDIAN_NUMBER = '7011039707'

export function getWhatsAppSupportUrl(message?: string): string {
  const text = encodeURIComponent(
    message || 'Hello! I need help with Virtual Number activation.'
  )
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${text}`
}

export const INDIAN_NUMBERS: VirtualNumberItem[] = [
  '+91 98765 43210',
  '+91 87654 32109',
  '+91 76543 21098',
  '+91 65432 10987',
  '+91 54321 09876',
  '+91 43210 98765',
  '+91 32109 87654',
].map((num, idx) => ({
  id: `in-${idx + 1}`,
  number: num,
  country: 'IN',
  countryLabel: 'Indian Number',
  priceDisplay: '₹250',
  amountNumeric: 250,
  upiAmountInr: 250,
}))

export const US_NUMBERS: VirtualNumberItem[] = [
  '+1 201 555 0123',
  '+1 305 555 0187',
  '+1 415 555 0199',
  '+1 702 555 0168',
  '+1 310 555 0134',
  '+1 646 555 0172',
  '+1 773 555 0156',
].map((num, idx) => ({
  id: `us-${idx + 1}`,
  number: num,
  country: 'US',
  countryLabel: 'US Number',
  priceDisplay: '₹450',
  amountNumeric: 450,
  upiAmountInr: 450,
}))

export const ALL_VIRTUAL_NUMBERS: VirtualNumberItem[] = [
  ...INDIAN_NUMBERS,
  ...US_NUMBERS,
]
