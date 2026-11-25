import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { canWriteRole } from '../lib/roles';
import { toast } from 'sonner';

export default function ReadonlyGuard({ children }) {
  const { role } = useAuth();
  const canWrite = canWriteRole(role);

  if (!canWrite) {
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          toast.error('Tài khoản VIEWER ở chế độ chỉ xem, không được phép thao tác!');
        }}
        className="opacity-50 cursor-not-allowed inline-block relative group"
        title="Chế độ chỉ xem (Viewer)"
      >
        <div className="absolute inset-0 z-10 cursor-not-allowed" />
        {children}
      </div>
    );
  }

  return <>{children}</>;
}