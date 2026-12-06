import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/AppProviders'
import { router } from '@/app/router'
import { CustomCursor } from '@/components/ui'

export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
      <CustomCursor />
    </AppProviders>
  )
}
