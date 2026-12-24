<?php

namespace App\Enums;

enum ReportStatus: string
{
    case Draft = 'draft';
    case Final = 'final';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Final => 'Final',
        };
    }

    public function isDraft(): bool
    {
        return $this === self::Draft;
    }

    public function isFinal(): bool
    {
        return $this === self::Final;
    }
}
