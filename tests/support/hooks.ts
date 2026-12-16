import { AfterAll, Before, BeforeAll } from '@cucumber/cucumber';
import { config } from './config';
import { openMeteo } from './world';

BeforeAll(() => openMeteo.start(config.stubPort));

Before(() => openMeteo.reset());

AfterAll(() => openMeteo.stop());
