<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Context;

abstract class ErpSeeder extends Seeder
{
    /**
     * @param  array<mixed>  $parameters
     */
    public function __invoke(array $parameters = []): mixed
    {
        return Context::scope(
            fn () => parent::__invoke($parameters),
            hidden: ['erp.seeding' => true],
        );
    }
}
