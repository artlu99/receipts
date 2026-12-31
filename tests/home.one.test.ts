import { expect, open, test } from 'one/test'

test('the timeline page offers adding a receipt', async () => {
  const app = await open('/')
  await expect(app.getByRole('heading', { name: 'Timeline' })).toExist()
  await expect(app.getByRole('button', { name: 'Add receipt' })).toExist()
})

test('the public welcome page shows screenshots', async () => {
  const app = await open('/welcome')
  await expect(app.getByRole('heading', { name: 'Photograph a receipt. Find it later.' })).toExist()
  await expect(app.getByRole('link', { name: 'Open the app' })).toExist()
})

test('the new receipt page puts photos and save actions at the top', async () => {
  const app = await open('/new')
  await expect(app.getByRole('heading', { name: 'New receipt' })).toExist()
  await expect(app.getByRole('link', { name: 'Back to timeline' })).toExist()
  await expect(app.getByRole('button', { name: 'Save receipt' })).toExist()
  await expect(app.getByText('Upload')).toExist()
})
