import { useState } from 'react';
import AdminLayout, { type AdminModuleKey } from './AdminLayout';
import OverviewModule from './modules/OverviewModule';
import TimingsModule from './modules/TimingsModule';
import DarshanamModule from './modules/DarshanamModule';
import SevaModule from './modules/SevaModule';
import FestivalsModule from './modules/FestivalsModule';
import BookingsModule from './modules/BookingsModule';
import DevoteesModule from './modules/DevoteesModule';
import DonationsModule from './modules/DonationsModule';
import GalleryModule from './modules/GalleryModule';
import ContentModule from './modules/ContentModule';

export default function AdminDashboardPage() {
  const [activeModule, setActiveModule] = useState<AdminModuleKey>('overview');

  return (
    <AdminLayout activeModule={activeModule} onSelectModule={setActiveModule}>
      {activeModule === 'overview' && <OverviewModule />}
      {activeModule === 'timings' && <TimingsModule />}
      {activeModule === 'darshanam' && <DarshanamModule />}
      {activeModule === 'seva' && <SevaModule />}
      {activeModule === 'festivals' && <FestivalsModule />}
      {activeModule === 'bookings' && <BookingsModule />}
      {activeModule === 'devotees' && <DevoteesModule />}
      {activeModule === 'donations' && <DonationsModule />}
      {activeModule === 'gallery' && <GalleryModule />}
      {activeModule === 'content' && <ContentModule />}
    </AdminLayout>
  );
}
