import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FilterProvider } from './context/FilterContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Sessions from './pages/Sessions'
import Instructors from './pages/Instructors'
import Cohorts from './pages/Cohorts'
import Comments from './pages/Comments'

function Protected({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <Protected>
              <FilterProvider>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Overview />} />
                    <Route path="/sessions" element={<Sessions />} />
                    <Route path="/instructors" element={<Instructors />} />
                    <Route path="/cohorts" element={<Cohorts />} />
                    <Route path="/comments" element={<Comments />} />
                  </Routes>
                </Layout>
              </FilterProvider>
            </Protected>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
