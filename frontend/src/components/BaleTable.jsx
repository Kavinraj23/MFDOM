function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(value))
}

export default function BaleTable({ posts }) {
  if (!posts.length) {
    return (
      <div className="empty-state">
        <h3>No bale posts yet</h3>
        <p>Your inventory posts will appear here after you add your first field load.</p>
      </div>
    )
  }

  return (
    <div className="table-shell">
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Bales</th>
            <th>Picked Up</th>
            <th>Loads Needed</th>
            <th>Status</th>
            <th>Posted</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.id}>
              <td>{post.field_name || 'Unspecified field'}</td>
              <td>{post.bale_count}</td>
              <td>{post.picked_up_bales || 0}</td>
              <td>{post.loads_required ?? 0}</td>
              <td>
                <span className="status-pill">{post.status}</span>
              </td>
              <td>{formatDate(post.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
