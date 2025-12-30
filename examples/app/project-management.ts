/*
# Proje yönetimi örneği
Bu örnek, pano (dashboard), proje detayları, görevler, siparişler, notlar ve kişisel çalışma alanı için temel veri modelini sağlar.

# Adımlar
Step 1: Gerekli tabloları oluşturun
yarn run:example app/project-management db:sync

Step 2: Uygulamayı başlatın
yarn run:example app/project-management start

Step 3: Dashboard kartlarını görüntüleyin
curl http://localhost:13000/api/project-dashboard:list
*/

import { Application } from '@nocobase/server';
import dayjs from 'dayjs';
import { Op } from 'sequelize';

const app = new Application({
  database: {
    logging: process.env.DB_LOGGING === 'on' ? console.log : false,
    dialect: process.env.DB_DIALECT as any,
    storage: process.env.DB_STORAGE,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT as any,
    timezone: process.env.DB_TIMEZONE,
    tablePrefix: 'pm_',
  },
  resourcer: {
    prefix: '/api',
  },
  plugins: [],
});

const taskStatusEnum = [
  { label: 'Beklemede', value: 'pending' },
  { label: 'Devam Ediyor', value: 'in_progress' },
  { label: 'Tamamlandı', value: 'completed' },
  { label: 'Gecikti', value: 'overdue' },
];

const orderStatusEnum = [
  { label: 'Beklemede', value: 'pending' },
  { label: 'Sipariş Edildi', value: 'ordered' },
  { label: 'İptal', value: 'cancelled' },
];

const orderFinalStatusEnum = [
  { label: 'Beklemede', value: 'pending' },
  { label: 'Teslim Alındı', value: 'received' },
  { label: 'Hatalı Ürün', value: 'faulty' },
];

const personalEventEnum = [
  { label: 'Takvim', value: 'calendar' },
  { label: 'Anımsatıcı', value: 'reminder' },
  { label: 'Not', value: 'note' },
];

const calculateRemainingDays = (dueDate?: Date | string | null) => {
  if (!dueDate) {
    return null;
  }
  return dayjs(dueDate).diff(dayjs(), 'day');
};

app.collection({
  name: 'members',
  title: 'Kullanıcılar',
  fields: [
    {
      type: 'string',
      name: 'fullName',
      interface: 'input',
      uiSchema: {
        type: 'string',
        title: 'Ad Soyad',
        'x-component': 'Input',
      },
    },
    {
      type: 'string',
      name: 'email',
      unique: true,
      interface: 'email',
      uiSchema: {
        type: 'string',
        title: 'E-posta',
        'x-component': 'Input',
      },
    },
    {
      type: 'string',
      name: 'role',
      uiSchema: {
        type: 'string',
        title: 'Rol',
        'x-component': 'Select',
        enum: [
          { label: 'Yönetici', value: 'admin' },
          { label: 'Proje Yöneticisi', value: 'project_manager' },
          { label: 'Ekip Üyesi', value: 'member' },
        ],
      },
    },
  ],
});

app.collection({
  name: 'projects',
  title: 'Projeler',
  fields: [
    { type: 'string', name: 'customerName', uiSchema: { title: 'Müşteri Adı' } },
    {
      type: 'text',
      name: 'projectName',
      uiSchema: { title: 'Proje Adı', 'x-component': 'Input.RichText' },
    },
    { type: 'date', name: 'saleDate', uiSchema: { title: 'Satış Tarihi' } },
    { type: 'date', name: 'startDate', uiSchema: { title: 'Başlangıç Tarihi' } },
    { type: 'date', name: 'dueDate', uiSchema: { title: 'Termin Tarihi' } },
    { type: 'text', name: 'description', uiSchema: { title: 'Proje Açıklaması', 'x-component': 'Input.RichText' } },
    {
      type: 'integer',
      name: 'remainingDays',
      uiSchema: { title: 'Termine Kalan Süre (gün)' },
    },
    {
      type: 'boolean',
      name: 'isOverdue',
      defaultValue: false,
      uiSchema: { title: 'Gecikti mi?' },
    },
    {
      type: 'boolean',
      name: 'archived',
      defaultValue: false,
      uiSchema: { title: 'Arşivlendi' },
    },
    {
      type: 'boolean',
      name: 'template',
      defaultValue: false,
      uiSchema: { title: 'Şablon Olarak Kaydet' },
    },
    { type: 'hasMany', name: 'subProjects', target: 'subProjects' },
    { type: 'hasMany', name: 'tasks', target: 'tasks' },
    { type: 'hasMany', name: 'orders', target: 'orders' },
    { type: 'hasMany', name: 'notes', target: 'projectNotes' },
    { type: 'hasMany', name: 'messages', target: 'projectMessages' },
  ],
});

app.collection({
  name: 'subProjects',
  title: 'Alt Projeler',
  fields: [
    { type: 'string', name: 'title', uiSchema: { title: 'Alt Proje Başlığı' } },
    { type: 'text', name: 'description', uiSchema: { title: 'Alt Proje Açıklaması' } },
    { type: 'belongsTo', name: 'project', target: 'projects' },
    { type: 'hasMany', name: 'tasks', target: 'tasks' },
    { type: 'hasMany', name: 'orders', target: 'orders' },
  ],
});

app.collection({
  name: 'tasks',
  title: 'Görevler',
  fields: [
    { type: 'text', name: 'description', uiSchema: { title: 'Görev Açıklaması' } },
    { type: 'date', name: 'assignedDate', uiSchema: { title: 'Verildiği Tarih' } },
    { type: 'date', name: 'dueDate', uiSchema: { title: 'Son Tarih' } },
    { type: 'belongsTo', name: 'project', target: 'projects' },
    { type: 'belongsTo', name: 'subProject', target: 'subProjects' },
    { type: 'belongsTo', name: 'assignee', target: 'members' },
    {
      type: 'string',
      name: 'status',
      defaultValue: 'pending',
      uiSchema: { title: 'Durum', 'x-component': 'Select', enum: taskStatusEnum },
    },
    { type: 'text', name: 'note', uiSchema: { title: 'Not' } },
    { type: 'date', name: 'completedAt', uiSchema: { title: 'Tamamlanma Tarihi' } },
  ],
});

app.collection({
  name: 'orders',
  title: 'Siparişler',
  fields: [
    { type: 'date', name: 'orderDate', uiSchema: { title: 'Tarih' } },
    { type: 'string', name: 'summary', uiSchema: { title: 'Sipariş Açıklaması' } },
    { type: 'integer', name: 'quantity', uiSchema: { title: 'Miktar' } },
    { type: 'belongsTo', name: 'project', target: 'projects' },
    { type: 'belongsTo', name: 'subProject', target: 'subProjects' },
    { type: 'string', name: 'orderedBy', uiSchema: { title: 'Sipariş Eden' } },
    {
      type: 'string',
      name: 'status',
      defaultValue: 'pending',
      uiSchema: { title: 'Sipariş Durumu', 'x-component': 'Select', enum: orderStatusEnum },
    },
    {
      type: 'date',
      name: 'orderDueDate',
      uiSchema: { title: 'Sipariş Termin Tarihi' },
    },
    {
      type: 'string',
      name: 'finalStatus',
      defaultValue: 'pending',
      uiSchema: { title: 'Sipariş Son Durum', 'x-component': 'Select', enum: orderFinalStatusEnum },
    },
    {
      type: 'boolean',
      name: 'delayed',
      defaultValue: false,
      uiSchema: { title: 'Gecikti mi?' },
    },
  ],
});

app.collection({
  name: 'projectNotes',
  title: 'Proje Notları',
  fields: [
    { type: 'text', name: 'body', uiSchema: { title: 'Notlar', 'x-component': 'Input.RichText' } },
    { type: 'belongsTo', name: 'project', target: 'projects' },
    { type: 'belongsTo', name: 'author', target: 'members' },
  ],
});

app.collection({
  name: 'projectMessages',
  title: 'Proje Yazışmaları',
  fields: [
    { type: 'text', name: 'message', uiSchema: { title: 'Mesaj' } },
    { type: 'belongsTo', name: 'project', target: 'projects' },
    { type: 'belongsTo', name: 'author', target: 'members' },
  ],
});

app.collection({
  name: 'personalEvents',
  title: 'Kişisel Takvim & Anımsatıcılar',
  fields: [
    { type: 'string', name: 'title', uiSchema: { title: 'Başlık' } },
    { type: 'date', name: 'startDate', uiSchema: { title: 'Başlangıç' } },
    { type: 'date', name: 'endDate', uiSchema: { title: 'Bitiş' } },
    {
      type: 'string',
      name: 'kind',
      defaultValue: 'calendar',
      uiSchema: { title: 'Tür', 'x-component': 'Select', enum: personalEventEnum },
    },
    { type: 'text', name: 'notes', uiSchema: { title: 'Notlar' } },
    { type: 'belongsTo', name: 'owner', target: 'members' },
    { type: 'boolean', name: 'done', defaultValue: false, uiSchema: { title: 'Tamamlandı' } },
  ],
});

app.collection({
  name: 'personalTasks',
  title: 'Kişisel Görevler',
  fields: [
    { type: 'text', name: 'description', uiSchema: { title: 'Görev' } },
    { type: 'belongsTo', name: 'assignee', target: 'members' },
    { type: 'date', name: 'dueDate', uiSchema: { title: 'Son Tarih' } },
    {
      type: 'string',
      name: 'status',
      defaultValue: 'pending',
      uiSchema: { title: 'Durum', 'x-component': 'Select', enum: taskStatusEnum },
    },
  ],
});

app.db.on('projects.beforeSave', (model) => {
  const remaining = calculateRemainingDays(model.get('dueDate'));
  model.set('remainingDays', remaining);
  model.set('isOverdue', typeof remaining === 'number' ? remaining < 0 : false);
});

app.db.on('tasks.beforeSave', (model) => {
  const status = model.get('status');
  const dueDate = model.get('dueDate');
  const completedAt = model.get('completedAt');
  const isCompleted = status === 'completed';
  if (isCompleted && !completedAt) {
    model.set('completedAt', dayjs().toDate());
  }
  if (!isCompleted && dueDate && dayjs(dueDate).isBefore(dayjs(), 'day')) {
    model.set('status', 'overdue');
  }
});

app.db.on('orders.beforeSave', (model) => {
  const status = model.get('status');
  const dueDate = model.get('orderDueDate');
  const finalStatus = model.get('finalStatus');
  if (status === 'ordered' && !dueDate) {
    throw new Error('Sipariş termin tarihi sipariş verildiğinde zorunludur.');
  }
  if (dueDate && !['received', 'cancelled'].includes(finalStatus)) {
    model.set('delayed', dayjs(dueDate).isBefore(dayjs(), 'day'));
  } else {
    model.set('delayed', false);
  }
});

app.db.on('projectMessages.beforeUpdate', () => {
  throw new Error('Proje içi yazışmalar düzenlenemez.');
});

app.db.on('projectMessages.beforeDestroy', () => {
  throw new Error('Proje içi yazışmalar silinemez.');
});

app.resource({
  name: 'project-dashboard',
  actions: {
    async list(ctx, next) {
      const now = dayjs();
      const projectModel = ctx.db.getCollection('projects').model;
      const taskModel = ctx.db.getCollection('tasks').model;
      const orderModel = ctx.db.getCollection('orders').model;
      const projects = await projectModel.findAll({
        where: { archived: false, template: false },
        raw: true,
      });

      const projectCards = [];
      for (const project of projects) {
        const delayedTaskCount = await taskModel.count({
          where: { projectId: project.id, status: 'overdue' },
        });
        const delayedOrderCount = await orderModel.count({
          where: {
            projectId: project.id,
            status: 'ordered',
            delayed: true,
          },
        });
        projectCards.push({
          id: project.id,
          projectName: project.projectName,
          customerName: project.customerName,
          saleDate: project.saleDate,
          deliveryDate: project.dueDate,
          remainingDays: project.remainingDays ?? calculateRemainingDays(project.dueDate),
          delayedTaskCount,
          delayedOrderCount,
        });
      }

      const personalEvents = await ctx.db.getCollection('personalEvents').model.findAll({
        where: { kind: { [Op.in]: ['calendar', 'reminder', 'note'] } },
        raw: true,
      });

      const personalTasks = await ctx.db.getCollection('personalTasks').model.findAll({
        where: { status: { [Op.ne]: 'completed' } },
        raw: true,
      });

      ctx.body = {
        projects: projectCards,
        personal: {
          events: personalEvents,
          personalTasks,
          generatedAt: now.toISOString(),
        },
      };

      await next();
    },
  },
});

if (require.main === module) {
  app.runAsCLI();
}

export default app;
