import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { canWriteRole } from '../lib/roles';
import { toast } from 'sonner';

export default function PermissionButton({
  children,
  onClick,
  className = '',
  disabled = false,
  ...props
}) {
  const { role } = useAuth();
  const canWrite = canWriteRole(role);

  const handleClick = (e) => {
    if (!canWrite) {
      e.preventDefault();
      toast.error('Tài khoản VIEWER chỉ có quyền xem, không được phép thao tác!');
      return;
    }
    if (onClick) onClick(e);
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      disabled={disabled}
      className={`${className} ${!canWrite ? 'opacity-60 cursor-not-allowed bg-slate-700 hover:bg-slate-700' : ''}`}
      title={!canWrite ? 'Tài khoản Viewer không có quyền thực hiện thao tác này' : ''}
    >
      {children}
    </button>
  );
}