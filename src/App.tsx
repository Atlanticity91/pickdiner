import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { Gallery } from './routes/Gallery'
import { Home } from './routes/Home'
import { Map } from './routes/Map'
import { Settings } from './routes/Settings'
import { AddRestaurant } from './routes/AddRestaurant'
import { RestaurantDetail } from './routes/RestaurantDetail'
import { AddNote } from './routes/AddNote'
import { Pick } from './routes/Pick'
import { PickResult } from './routes/PickResult'

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="gallery/add" element={<AddRestaurant />} />
          <Route path="map" element={<Map />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="restaurant/:id" element={<RestaurantDetail />} />
        <Route path="restaurant/:id/note" element={<AddNote />} />
        <Route path="pick" element={<Pick />} />
        <Route path="pick/result" element={<PickResult />} />
      </Routes>
    </HashRouter>
  )
}
