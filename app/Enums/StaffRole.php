<?php

namespace App\Enums;

enum StaffRole: string
{
    case PropertyAdmin = 'property_admin';
    case OperationsManager = 'operations_manager';

    public function label(): string
    {
        return match ($this) {
            self::PropertyAdmin => 'Admin Properti',
            self::OperationsManager => 'Manajer Operasional',
        };
    }

    public function canManageReports(): bool
    {
        return $this === self::PropertyAdmin;
    }
}
