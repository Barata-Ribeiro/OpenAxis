import Heading from '@/components/common/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Card, CardContent } from '@/components/ui/card';
import { agenda } from '@/routes/erp';
import { Head } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';

export default function ServicesIndex() {
    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title="Service schedule" />

            <Heading title="Service schedule" description="Manage and view all scheduled services within the system." />

            <Card>
                {/* // TODO: Implement calendar with 'react-aria-components'; wrapping both the date selector and the calendar
                    grid with AriaCalendar to support the CalendarMonthPicker, CalendarYearPicker and proper accessibility */}

                {/* Implement button to create new service using ModalLink and Inertiaui/modal */}
                <CardContent className="grid size-full grid-cols-2 items-start justify-start">
                    <div className="grid gap-8">
                        <ButtonGroup>
                            <Button variant="ghost">
                                January <ChevronDown />
                            </Button>
                            <Button variant="ghost">
                                2026 <ChevronDown />
                            </Button>
                        </ButtonGroup>

                        <div className="grid gap-0.5">
                            <p className="font-mono text-6xl tabular-nums">23</p>
                            <p className="font-mono text-3xl">Wednesday</p>
                        </div>

                        <div className="grid gap-2">
                            <p className="font-semibold">Scheduled Services</p>
                            <ul className="grid list-none gap-2">
                                <li className="inline-flex items-center gap-x-2">
                                    <Badge variant="secondary">9:00am</Badge> Service 1
                                </li>
                                <li className="inline-flex items-center gap-x-2">
                                    <Badge variant="secondary">10:00am</Badge> Service 2
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 justify-start gap-20">
                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">SUN</li>
                            <li>
                                <Button variant="ghost" className="text-muted-foreground">
                                    28
                                </Button>
                            </li>
                            <li>
                                <Button variant="ghost">4</Button>
                            </li>
                            <li>
                                <Button variant="ghost">11</Button>
                            </li>
                            <li>
                                <Button variant="ghost">18</Button>
                            </li>
                            <li>
                                <Button variant="ghost">25</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">MON</li>
                            <li>
                                <Button variant="ghost" className="text-muted-foreground">
                                    29
                                </Button>
                            </li>
                            <li>
                                <Button variant="ghost" className="relative">
                                    5
                                    <Badge className="absolute -top-2 -right-2 h-5 min-w-5 rounded-full border-2 border-background bg-blue-500 px-1 text-xs text-white tabular-nums">
                                        3
                                    </Badge>
                                </Button>
                            </li>
                            <li>
                                <Button variant="ghost">12</Button>
                            </li>
                            <li>
                                <Button variant="ghost">19</Button>
                            </li>
                            <li>
                                <Button variant="ghost">26</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">TUE</li>
                            <li>
                                <Button variant="ghost" className="text-muted-foreground">
                                    30
                                </Button>
                            </li>
                            <li>
                                <Button variant="ghost">6</Button>
                            </li>
                            <li>
                                <Button variant="ghost">13</Button>
                            </li>
                            <li>
                                <Button variant="ghost">20</Button>
                            </li>
                            <li>
                                <Button variant="ghost">27</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">WED</li>
                            <li>
                                <Button variant="ghost" className="text-muted-foreground">
                                    31
                                </Button>
                            </li>
                            <li>
                                <Button variant="ghost">7</Button>
                            </li>
                            <li>
                                <Button variant="ghost">14</Button>
                            </li>
                            <li>
                                <Button variant="ghost">21</Button>
                            </li>
                            <li>
                                <Button variant="ghost">28</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">THU</li>
                            <li>
                                <Button variant="ghost">1</Button>
                            </li>
                            <li>
                                <Button variant="ghost">8</Button>
                            </li>
                            <li>
                                <Button variant="ghost">15</Button>
                            </li>
                            <li>
                                <Button variant="ghost">22</Button>
                            </li>
                            <li>
                                <Button variant="ghost">29</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">FRI</li>
                            <li>
                                <Button variant="ghost">2</Button>
                            </li>
                            <li>
                                <Button variant="ghost">9</Button>
                            </li>
                            <li>
                                <Button variant="ghost">16</Button>
                            </li>
                            <li>
                                <Button variant="ghost">23</Button>
                            </li>
                            <li>
                                <Button variant="ghost">30</Button>
                            </li>
                        </ul>

                        <ul className="grid place-items-center gap-4">
                            <li className="font-bold">SAT</li>
                            <li>
                                <Button variant="ghost">3</Button>
                            </li>
                            <li>
                                <Button variant="ghost">10</Button>
                            </li>
                            <li>
                                <Button variant="ghost">17</Button>
                            </li>
                            <li>
                                <Button variant="ghost">24</Button>
                            </li>
                            <li>
                                <Button variant="ghost">31</Button>
                            </li>
                        </ul>
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}

ServicesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Service schedule',
            href: agenda(),
        },
    ],
};
