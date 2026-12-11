const express = require('express');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  idParamSchema,
} = require('../validators/schemas');
const controller = require('../controllers/applicationController');

const router = express.Router();

// Every route below requires a logged-in user.
router.use(protect);

// "/stats" must be registered before "/:id", otherwise Express would treat "stats" as an id.
router.get('/stats', controller.getStats);

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), controller.listApplications)
  .post(validate(createApplicationSchema), controller.createApplication);

router
  .route('/:id')
  .all(validate(idParamSchema, 'params'))
  .get(controller.getApplication)
  .patch(validate(updateApplicationSchema), controller.updateApplication)
  .delete(controller.deleteApplication);

module.exports = router;
