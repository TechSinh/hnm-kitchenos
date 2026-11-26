import React from 'react';
import MobileWardDeliveryView from './MobileWardDeliveryView';

export default function StandaloneWardDeliveryPage({ kioskSession = null }) {
  return <MobileWardDeliveryView kioskSession={kioskSession} />;
}