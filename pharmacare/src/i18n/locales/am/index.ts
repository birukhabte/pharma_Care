import { common } from './common';
import { auth } from './auth';
import { dashboard } from './dashboard';
import { notifications } from './notifications';
import { customers } from './customers';
import { medicines } from './medicines';
import { suppliers } from './suppliers';
import { prescriptions } from './prescriptions';
import { users } from './users';
import { inventory } from './inventory';
import { reports } from './reports';
import { sales } from './sales';
import { settings } from './settings';

export const am = {
  ...common,
  auth,
  dashboard,
  notifications,
  customers,
  medicines,
  suppliers,
  prescriptions,
  users,
  inventory,
  reports,
  sales,
  settings,
};
