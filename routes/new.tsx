import { useRouter } from 'one'
import { ReceiptForm } from '../components/ReceiptForm'
import { pageStyle } from '../components/ui'
import { createReceipt } from '../lib/api'

export default function NewReceiptPage() {
  const router = useRouter()
  return (
    <main style={{ ...pageStyle, paddingInline: 16 }}>
      <ReceiptForm
        title="New receipt"
        submitLabel="Save receipt"
        onSubmit={async (draft, files) => {
          const receipt = await createReceipt(draft, files)
          router.replace(`/receipt/${receipt.id}`)
        }}
      />
    </main>
  )
}
