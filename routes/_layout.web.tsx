import { Slot } from 'one'
import { RegisterSW } from '../components/RegisterSW'
import { UpdateBanner } from '../components/UpdateBanner'
import '../components/App.css'

export default function Layout() {
  return (
    <>
      <RegisterSW />
      <UpdateBanner />
      <Slot />
    </>
  )
}
