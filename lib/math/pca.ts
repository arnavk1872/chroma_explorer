export function reduceTo2D(embeddings: number[][]): number[][] {
  if (embeddings.length === 0) {
    return []
  }

  if (embeddings.length === 1) {
    return [[0, 0]]
  }

  const dim = embeddings[0].length
  const n = embeddings.length

  const mean = new Array(dim).fill(0)
  for (const embedding of embeddings) {
    for (let i = 0; i < dim; i++) {
      mean[i] += embedding[i]
    }
  }
  for (let i = 0; i < dim; i++) {
    mean[i] /= n
  }

  const centered: number[][] = embeddings.map((emb) =>
    emb.map((val, i) => val - mean[i])
  )

  const covariance: number[][] = []
  for (let i = 0; i < dim; i++) {
    covariance[i] = new Array(dim).fill(0)
    for (let j = 0; j < dim; j++) {
      let sum = 0
      for (let k = 0; k < n; k++) {
        sum += centered[k][i] * centered[k][j]
      }
      covariance[i][j] = sum / (n - 1)
    }
  }

  const eigenvalues = powerIteration(covariance, 2)
  const eigenvectors = getEigenvectors(covariance, eigenvalues)

  const result: number[][] = []
  for (const vec of centered) {
    const x = dotProduct(vec, eigenvectors[0])
    const y = dotProduct(vec, eigenvectors[1])
    result.push([x, y])
  }

  return result
}

function powerIteration(matrix: number[][], numComponents: number): number[] {
  const dim = matrix.length
  const eigenvalues: number[] = []

  for (let comp = 0; comp < numComponents; comp++) {
    let vector = new Array(dim).fill(0).map(() => Math.random())
    let prevVector: number[]

    for (let iter = 0; iter < 100; iter++) {
      prevVector = [...vector]
      vector = matrixVectorMultiply(matrix, vector)
      vector = normalize(vector)

      if (comp > 0) {
        for (let i = 0; i < comp; i++) {
          const proj = dotProduct(vector, prevVector)
          for (let j = 0; j < dim; j++) {
            vector[j] -= proj * prevVector[j]
          }
        }
        vector = normalize(vector)
      }

      if (iter > 0 && dotProduct(vector, prevVector) > 0.9999) {
        break
      }
    }

    const eigenvalue = dotProduct(matrixVectorMultiply(matrix, vector), vector)
    eigenvalues.push(eigenvalue)
  }

  return eigenvalues
}

function getEigenvectors(
  matrix: number[][],
  eigenvalues: number[]
): number[][] {
  const dim = matrix.length
  const eigenvectors: number[][] = []

  for (const eigenvalue of eigenvalues) {
    let vector = new Array(dim).fill(0).map(() => Math.random())

    for (let iter = 0; iter < 100; iter++) {
      const prevVector = [...vector]
      vector = matrixVectorMultiply(matrix, vector)
      for (let i = 0; i < dim; i++) {
        vector[i] -= eigenvalue * prevVector[i]
      }
      vector = normalize(vector)

      if (iter > 0 && dotProduct(vector, prevVector) > 0.9999) {
        break
      }
    }

    eigenvectors.push(vector)
  }

  return eigenvectors
}

function matrixVectorMultiply(matrix: number[][], vector: number[]): number[] {
  const result: number[] = []
  for (let i = 0; i < matrix.length; i++) {
    let sum = 0
    for (let j = 0; j < vector.length; j++) {
      sum += matrix[i][j] * vector[j]
    }
    result.push(sum)
  }
  return result
}

function dotProduct(a: number[], b: number[]): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i]
  }
  return sum
}

function normalize(vector: number[]): number[] {
  const magnitude = Math.sqrt(dotProduct(vector, vector))
  if (magnitude === 0) {
    return vector
  }
  return vector.map((v) => v / magnitude)
}


