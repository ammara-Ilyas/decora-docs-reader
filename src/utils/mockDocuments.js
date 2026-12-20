/**
 * Document Database Initial Configuration.
 * No hardcoded or dummy files.
 * The application starts with zero documents and only populates
 * documents explicitly imported or opened by the user.
 */

export const INITIAL_MOCK_DOCUMENTS = [];

export const CATEGORIES = [
  { id: 'all', name: 'All Docs', type: 'all', count: 0, color: 'teal', icon: 'Folder' },
  { id: 'pdf', name: 'PDF', type: 'pdf', count: 0, color: 'red', icon: 'FileText' },
  { id: 'word', name: 'Word', type: 'word', count: 0, color: 'blue', icon: 'FileCode' },
  { id: 'excel', name: 'Excel', type: 'excel', count: 0, color: 'emerald', icon: 'FileSpreadsheet' },
  { id: 'ppt', name: 'PowerPoint', type: 'ppt', count: 0, color: 'orange', icon: 'Presentation' },
  { id: 'image', name: 'Images', type: 'image', count: 0, color: 'purple', icon: 'Image' },
];
