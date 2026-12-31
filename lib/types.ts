export type ReceiptImage = {
  id: string
  key: string
  contentType: string
  filename: string
  size: number
}

export type Receipt = {
  id: string
  title: string
  merchant: string
  amount: string
  currency: string
  date: string
  notes: string
  createdAt: string
  updatedAt: string
  images: ReceiptImage[]
}

export type ReceiptSummary = {
  id: string
  title: string
  merchant: string
  amount: string
  currency: string
  date: string
  updatedAt: string
  thumbKey: string | null
  imageCount: number
}

export type ReceiptDraft = {
  title: string
  merchant: string
  amount: string
  currency: string
  date: string
  notes: string
}
